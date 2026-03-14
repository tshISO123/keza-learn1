
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { create, all } from 'mathjs';
import { motion, AnimatePresence } from 'framer-motion';
import { BoardPayload } from './BoardRegistry';
import { GeometryEngine, Point } from '../../../core/math/geometry';
import { Icons } from '../../common/Icons';
import { useUiStore } from '../../../services/store';
import { findAllCriticalPoints, findIntersections } from '../../../core/math/criticalPoints';

const GRAPH_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#06b6d4', '#84cc16'];

// Throttle Utility for Phase 2 Optimization
function throttle(func: Function, limit: number) {
    let inThrottle: boolean;
    let timer: any = null;
    const wrapped = function(this: any, ...args: any[]) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            timer = setTimeout(() => { inThrottle = false; timer = null; }, limit);
        }
    };
    (wrapped as any).cancel = () => { if (timer) { clearTimeout(timer); timer = null; } inThrottle = false; };
    return wrapped as any;
}

/**
 * Enhanced ScientificSlate using Canvas2D
 * - Supports: Polynomial, Trig, Log, Exp, Inverse Trig, Rational, Radical functions
 * - Features: Auto-bounds adjustment, interactive pan/zoom, multi-function plotting
 */
export const ScientificSlate: React.FC<{ payload: BoardPayload }> = ({ payload }) => {
    const { liteMode } = useUiStore();
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [hoverPos, setHoverPos] = useState<Point | null>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    // Get feature toggles from payload, fall back to defaults
    const showGrid = (payload as any).showGrid !== undefined ? (payload as any).showGrid : true;
    const showAxes = (payload as any).showAxes !== undefined ? (payload as any).showAxes : true;
    const showLabels = (payload as any).showLabels !== undefined ? (payload as any).showLabels : true;
    const showCriticalPoints = (payload as any).showCriticalPoints !== undefined ? (payload as any).showCriticalPoints : true;
    const isLocked = (payload as any).isLocked || false;
    
    // Theme Logic
    const isPaper = payload.theme === 'paper';
    const bgClass = isPaper ? 'bg-white' : 'bg-[#050B18]';
    
    // 🎲 Extract angle mode from payload
    const angleMode: 'radians' | 'degrees' = (payload as any).angleMode || 'radians';
    
    // Interaction State
    const isDragging = useRef(false);
    const lastMousePos = useRef<{ x: number, y: number } | null>(null);

    // --- STABILITY FIX: Ref for bounds to prevent frequent throttler recreation ---
    const [bounds, setBounds] = useState({ minX: -10, maxX: 10, minY: -10, maxY: 10 });
    const boundsRef = useRef(bounds);
    useEffect(() => { boundsRef.current = bounds; }, [bounds]);

    // Plot Data Cache
    const plotDataRef = useRef<Record<string, Float32Array>>({});

    const math = useMemo(() => {
        const instance = create(all, {});
        const toRad = (x: number) => angleMode === 'degrees' ? x * (Math.PI / 180) : x;
        const fromRad = (x: number) => angleMode === 'degrees' ? x * (180 / Math.PI) : x;
        instance.import({
            // Trigonometric Functions
            sin: (x: number) => Math.sin(toRad(x)),
            cos: (x: number) => Math.cos(toRad(x)),
            tan: (x: number) => Math.tan(toRad(x)),
            asin: (x: number) => (Math.abs(x) <= 1 ? fromRad(Math.asin(x)) : NaN),
            acos: (x: number) => (Math.abs(x) <= 1 ? fromRad(Math.acos(x)) : NaN),
            atan: (x: number) => fromRad(Math.atan(x)),
            csc: (x: number) => 1 / Math.sin(toRad(x)),
            sec: (x: number) => 1 / Math.cos(toRad(x)),
            cot: (x: number) => 1 / Math.tan(toRad(x)),
            acsc: (x: number) => (Math.abs(x) >= 1 ? fromRad(Math.asin(1 / x)) : NaN),
            asec: (x: number) => (Math.abs(x) >= 1 ? fromRad(Math.acos(1 / x)) : NaN),
            acot: (x: number) => fromRad(Math.atan(1 / x)),
            // Absolute Value
            abs: (x: number) => Math.abs(x),
            // Natural Logarithm
            ln: (x: number) => Math.log(x),
            // Euler's Number
            e: Math.E
        }, { override: true });
        return instance;
    }, [angleMode]);

    const computePlotDataWithMathjs = (formula: string, width: number, bounds: any) => {
        try {
            const compiled = math.parse(formula).compile();
            const yValues = new Float32Array(width + 1);
            const stepX = (bounds.maxX - bounds.minX) / width;

            for (let i = 0; i <= width; i++) {
                const x = bounds.minX + i * stepX;
                const y = compiled.evaluate({ x });
                yValues[i] = typeof y === 'number' && Number.isFinite(y) ? y : NaN;
            }

            return yValues;
        } catch {
            return null;
        }
    };

    // Robust Data Extraction
    const rawData = payload.data || {};
    const effectiveData = rawData.data || rawData; 
    
    const rawCommands = effectiveData.commands || effectiveData.geometryData?.commands || [];
    const defaultFormula = effectiveData.logicPayload?.formula || effectiveData.formula || "";
    
    const commands = useMemo(() => {
        const cmds = [...(Array.isArray(rawCommands) ? rawCommands : [])];
        if (cmds.length === 0 && defaultFormula) {
            cmds.push({ type: 'plot', formula: defaultFormula });
        }
        return cmds;
    }, [rawCommands, defaultFormula]);

    const isGraph = effectiveData.isGraph ?? effectiveData.geometryData?.isGraph ?? true;

    // Function Type Detection
    const detectFunctionTypes = useMemo(() => {
        const isTrig = (str: string) => {
            if (!str) return false;
            const s = String(str).toLowerCase();
            return s.includes('sin') || s.includes('cos') || s.includes('tan') || s.includes('sec') || s.includes('cot') || s.includes('pi');
        };
        
        const isInverseTrig = (str: string) => {
            if (!str) return false;
            const s = String(str).toLowerCase();
            return s.includes('asin') || s.includes('acos') || s.includes('atan');
        };
        
        const isLog = (str: string) => {
            if (!str) return false;
            const s = String(str).toLowerCase();
            return s.includes('log(') || s.includes('ln(');
        };
        
        const isExponential = (str: string) => {
            if (!str) return false;
            const s = String(str).toLowerCase();
            // Detect e^x, a^x patterns where exponent contains x
            return /e\s*\*\*\s*x|e\^x|\d+\s*\*\*\s*x|\d+\^x|exp\(/.test(s) || (s.includes('^') && /\^.*x/.test(s));
        };
        
        let result = {
            isTrig: false,
            isInverseTrig: false,
            isLog: false,
            isExponential: false
        };
        
        commands.forEach((c: any) => {
            if (c.type === 'plot' && c.formula) {
                if (isTrig(c.formula)) result.isTrig = true;
                if (isInverseTrig(c.formula)) result.isInverseTrig = true;
                if (isLog(c.formula)) result.isLog = true;
                if (isExponential(c.formula)) result.isExponential = true;
            }
        });
        
        return result;
    }, [commands]);
    
    // Initial Bounds - Adaptive to function type or custom from payload
    const initialBounds = useMemo(() => {
        // Check if custom bounds are provided in the payload
        if (effectiveData.bounds && typeof effectiveData.bounds === 'object') {
            const { minX, maxX, minY, maxY } = effectiveData.bounds;
            if (typeof minX === 'number' && typeof maxX === 'number' && 
                typeof minY === 'number' && typeof maxY === 'number') {
                return { minX, maxX, minY, maxY };
            }
        }
        
        if (!isGraph) return { minX: 0, maxX: 100, minY: 0, maxY: 100 };
        
        // Inverse trig functions: arcsin, arccos, acos are restricted domain
        if (detectFunctionTypes.isInverseTrig) {
            return { minX: -1.5, maxX: 1.5, minY: -2, maxY: 2 };
        }
        
        // Logarithmic functions: log(x) is undefined for x <= 0
        if (detectFunctionTypes.isLog) {
            return { minX: 0.01, maxX: 10, minY: -3, maxY: 3 };
        }
        
        // Exponential functions: grow rapidly
        if (detectFunctionTypes.isExponential) {
            return { minX: -3, maxX: 3, minY: -1, maxY: 20 };
        }
        
        // Trigonometric functions: periodic
        if (detectFunctionTypes.isTrig) {
            return { minX: -Math.PI * 2.2, maxX: Math.PI * 2.2, minY: -3.5, maxY: 3.5 };
        }
        
        // Default: polynomial, rational, etc.
        return { minX: -10, maxX: 10, minY: -10, maxY: 10 };
    }, [isGraph, detectFunctionTypes, effectiveData.bounds]);

    useEffect(() => {
        setBounds(initialBounds);
    }, [initialBounds.minX, initialBounds.maxX, initialBounds.minY, initialBounds.maxY]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                const { width, height } = entry.contentRect;
                if (width > 0 && height > 0) {
                    setDimensions({ width, height });
                }
            }
        });

        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    // --- WORKER DISPATCH ---
    useEffect(() => {
        if (dimensions.width === 0 || dimensions.height === 0) return;

        const plotCommands = commands.filter((c: any) => c.type === 'plot' && c.formula);
        if (plotCommands.length === 0) {
            draw(); 
            return;
        }

        const w = liteMode ? dimensions.width / 2 : dimensions.width;
        
        // Plot with mathjs only
        plotCommands.forEach((cmd: any) => {
            const mathPlot = computePlotDataWithMathjs(cmd.formula, w, bounds);
            if (mathPlot) {
                plotDataRef.current[cmd.formula] = mathPlot;
                console.log('✅ [ScientificSlate] Mathjs plot computed:', cmd.formula);
            } else {
                plotDataRef.current[cmd.formula] = new Float32Array();
                console.warn('[ScientificSlate] Mathjs failed to plot:', cmd.formula);
            }
        });

        draw(); 
    }, [bounds.minX, bounds.maxX, commands, dimensions.width, dimensions.height, showGrid, showAxes, showLabels, showCriticalPoints, isPaper, payload.highlightedId, liteMode]);


    // --- DRAW LOGIC ---
    const draw = () => {
        const canvas = canvasRef.current;
        if (!canvas || dimensions.width === 0 || dimensions.height === 0) {
            console.warn('[ScientificSlate] Draw skipped:', { canvas: !!canvas, width: dimensions.width, height: dimensions.height, commands: commands.length });
            return;
        }
        
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;
        
        // OPTIMIZATION: Use 1.0 DPR in Lite Mode, else device DPR
        const dpr = liteMode ? 1 : (window.devicePixelRatio || 1);
        const w = dimensions.width;
        const h = dimensions.height;

        if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.scale(dpr, dpr);
        }
        
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); 
        ctx.clearRect(0, 0, w, h);

        // Fill background
        ctx.fillStyle = isPaper ? '#ffffff' : '#050B18';
        ctx.fillRect(0, 0, w, h);

        const engine = new GeometryEngine(w, h, bounds);

        // --- GRID & AXES RENDERING (Desmos-inspired) ---
        if (isGraph) {
            const rangeX = bounds.maxX - bounds.minX;
            let stepX = 1;
            
            // Adaptive grid step based on function type
            if (detectFunctionTypes.isTrig) {
                stepX = Math.PI / 2;
            } else if (detectFunctionTypes.isLog) {
                stepX = rangeX > 1 ? 1 : 0.1;
            } else if (detectFunctionTypes.isExponential) {
                stepX = rangeX > 10 ? 2 : 1;
            } else if (detectFunctionTypes.isInverseTrig) {
                stepX = 0.25;
            } else {
                if (rangeX > 100) stepX = 10;
                else if (rangeX > 50) stepX = 5;
                else if (rangeX > 20) stepX = 2;
                else if (rangeX < 5) stepX = 0.5;
            }

            const rangeY = bounds.maxY - bounds.minY;
            let stepY = 1;
            if (detectFunctionTypes.isExponential) {
                stepY = rangeY > 20 ? 5 : (rangeY > 10 ? 2 : 1);
            } else if (rangeY > 100) {
                stepY = 10;
            } else if (rangeY > 50) {
                stepY = 5;
            } else if (rangeY < 5) {
                stepY = 0.5;
            }

            // Draw grid lines
            if (showGrid) {
                ctx.strokeStyle = isPaper ? 'rgba(200, 200, 200, 0.4)' : 'rgba(100, 100, 150, 0.2)';
                ctx.lineWidth = 1;
                
                // Vertical Lines
                const startX = Math.floor(bounds.minX / stepX) * stepX;
                for (let x = startX; x <= bounds.maxX + 0.1; x += stepX) {
                    const p = engine.toPixels(x, 0);
                    // Axes (thicker lines at x=0 and y=0)
                    if (showAxes && Math.abs(x) < 0.01) {
                        ctx.strokeStyle = isPaper ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.5)';
                        ctx.lineWidth = 2;
                    } else {
                        ctx.strokeStyle = isPaper ? 'rgba(200, 200, 200, 0.4)' : 'rgba(100, 100, 150, 0.2)';
                        ctx.lineWidth = 1;
                    }
                    ctx.beginPath(); 
                    ctx.moveTo(p.x, 0); 
                    ctx.lineTo(p.x, h); 
                    ctx.stroke();
                }
                
                // Horizontal Lines
                const startY = Math.floor(bounds.minY / stepY) * stepY;
                for (let y = startY; y <= bounds.maxY + 0.1; y += stepY) {
                    const p = engine.toPixels(0, y);
                    if (showAxes && Math.abs(y) < 0.01) {
                        ctx.strokeStyle = isPaper ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.5)';
                        ctx.lineWidth = 2;
                    } else {
                        ctx.strokeStyle = isPaper ? 'rgba(200, 200, 200, 0.4)' : 'rgba(100, 100, 150, 0.2)';
                        ctx.lineWidth = 1;
                    }
                    ctx.beginPath(); 
                    ctx.moveTo(0, p.y); 
                    ctx.lineTo(w, p.y); 
                    ctx.stroke();
                }
            } else if (showAxes) {
                // Draw axes even without grid
                const originX = engine.toPixels(0, 0).x;
                const originY = engine.toPixels(0, 0).y;
                ctx.strokeStyle = isPaper ? 'rgba(0, 0, 0, 0.6)' : 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 2;
                // X-axis
                if (originY >= 0 && originY <= h) {
                    ctx.beginPath(); ctx.moveTo(0, originY); ctx.lineTo(w, originY); ctx.stroke();
                }
                // Y-axis
                if (originX >= 0 && originX <= w) {
                    ctx.beginPath(); ctx.moveTo(originX, 0); ctx.lineTo(originX, h); ctx.stroke();
                }
            }

            // Draw axis labels (Desmos style) - only if showLabels is enabled
            if (showLabels) {
                ctx.fillStyle = isPaper ? 'rgba(0, 0, 0, 0.7)' : 'rgba(255, 255, 255, 0.7)';
                ctx.font = '11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'top';

                // X-axis labels
                const startX = Math.floor(bounds.minX / stepX) * stepX;
                for (let x = startX; x <= bounds.maxX + 0.1; x += stepX) {
                    const p = engine.toPixels(x, bounds.minY);
                    let label = '';
                    
                    // Check if x-axis is in radian-like range for trig functions or custom radian domain
                    const isRadianRange = detectFunctionTypes.isTrig || (Math.abs(bounds.maxX) > 6 && Math.abs(bounds.maxX / Math.PI) < 10);
                    
                    if (isRadianRange) {
                        const piMultiple = x / Math.PI;
                        if (Math.abs(piMultiple) < 0.01) label = '0';
                        else if (Math.abs(piMultiple - 0.5) < 0.01) label = 'π/2';
                        else if (Math.abs(piMultiple + 0.5) < 0.01) label = '-π/2';
                        else if (Math.abs(piMultiple - 1) < 0.01) label = 'π';
                        else if (Math.abs(piMultiple + 1) < 0.01) label = '-π';
                        else if (Math.abs(piMultiple - 1.5) < 0.01) label = '3π/2';
                        else if (Math.abs(piMultiple + 1.5) < 0.01) label = '-3π/2';
                        else if (Math.abs(piMultiple - 2) < 0.01) label = '2π';
                        else if (Math.abs(piMultiple + 2) < 0.01) label = '-2π';
                        else if (Math.abs(piMultiple % 1) < 0.01 && Math.abs(piMultiple) > 0.01) {
                            const n = Math.round(piMultiple);
                            label = n === 1 ? 'π' : n === -1 ? '-π' : `${n}π`;
                        }
                    } else {
                        label = x.toFixed(1);
                    }
                    if (label) ctx.fillText(label, p.x, p.y + 5);
                }

                ctx.textAlign = 'right';
                ctx.textBaseline = 'middle';
                
                // Y-axis labels
                const startY = Math.floor(bounds.minY / stepY) * stepY;
                for (let y = startY; y <= bounds.maxY + 0.1; y += stepY) {
                    const p = engine.toPixels(bounds.minX, y);
                    const label = Math.abs(y) < 0.01 ? '0' : y.toFixed(1);
                    ctx.fillText(label, p.x - 8, p.y);
                }
            }
        }

        // --- PLOTTING (Desmos-style curves) ---
        let plotIndex = 0;
        const plotCommands = commands.filter((c: any) => c.type === 'plot' && c.formula);
        
        console.log('[ScientificSlate] Attempting to plot:', { 
            plotCommands: plotCommands.length,
            plotDataKeys: Object.keys(plotDataRef.current),
            bounds,
            width: dimensions.width
        });

        plotCommands.forEach((cmd: any) => {
            ctx.save();
            ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();

            const color = cmd.color || GRAPH_COLORS[plotIndex % GRAPH_COLORS.length];
            
            const yValues = plotDataRef.current[cmd.formula];
            
            if (yValues && yValues.length > 0) {
                // Draw with Desmos-like smoothness
                ctx.strokeStyle = color;
                ctx.lineWidth = 3; // Thicker lines for visibility
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.globalAlpha = 0.95;
                
                ctx.beginPath();
                const len = yValues.length;
                const stepX = (bounds.maxX - bounds.minX) / (liteMode ? dimensions.width / 2 : w);
                let started = false;
                
                for (let i = 0; i < len; i++) {
                    const y = yValues[i];
                    
                    // Skip NaN and infinite values, but render discontinuous curves
                    if (isNaN(y) || !Number.isFinite(y)) {
                        if (started) ctx.stroke();
                        started = false;
                        continue;
                    }
                    
                    const x = bounds.minX + i * stepX;
                    const p = engine.toPixels(x, y);
                    
                    if (!started) {
                        ctx.moveTo(p.x, p.y);
                        started = true;
                    } else {
                        ctx.lineTo(p.x, p.y);
                    }
                }
                
                if (started) ctx.stroke();
                
                console.log('[ScientificSlate] Plotted:', { formula: cmd.formula, points: len, color });
            } else {
                console.warn('[ScientificSlate] No yValues for formula:', cmd.formula);
            }
            
            ctx.restore();
            plotIndex++;
        });

        // --- RENDER CRITICAL POINTS (Intersections, Intercepts, Turning Points) ---
        if (isGraph && showCriticalPoints) {
            plotIndex = 0;
            const plotCommands = commands.filter((c: any) => c.type === 'plot' && c.formula);
            
            // Render individual critical points for each function
            plotCommands.forEach((cmd: any, cmdIndex: number) => {
                const criticalPoints = findAllCriticalPoints(cmd.formula, bounds);
                const color = cmd.color || GRAPH_COLORS[cmdIndex % GRAPH_COLORS.length];
                
                criticalPoints.forEach((pt) => {
                    const p = engine.toPixels(pt.x, pt.y);
                    
                    // Draw point circle
                    ctx.save();
                    ctx.fillStyle = color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 5, 0, 2 * Math.PI);
                    ctx.fill();
                    
                    // Draw white border for visibility
                    ctx.strokeStyle = isPaper ? '#ffffff' : '#050B18';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                    
                    // Draw label with background
                    ctx.save();
                    ctx.font = 'bold 12px sans-serif';
                    ctx.fillStyle = isPaper ? 'rgba(0, 0, 0, 0.9)' : 'rgba(255, 255, 255, 0.95)';
                    
                    const labelText = pt.label;
                    const metrics = ctx.measureText(labelText);
                    const labelWidth = metrics.width + 8;
                    const labelHeight = 18;
                    
                    // Position label above or below point to avoid overlap
                    const labelX = Math.max(5, Math.min(p.x - labelWidth / 2, w - labelWidth - 5));
                    const labelY = p.y < h / 2 ? p.y + 15 : p.y - 20;
                    
                    // Draw background rectangle
                    ctx.fillStyle = isPaper ? 'rgba(255, 255, 255, 0.95)' : 'rgba(5, 11, 24, 0.95)';
                    ctx.fillRect(labelX - 4, labelY - 14, labelWidth, labelHeight);
                    
                    // Draw text
                    ctx.fillStyle = isPaper ? 'rgba(0, 0, 0, 0.9)' : 'rgba(255, 255, 255, 0.95)';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'top';
                    ctx.fillText(labelText, labelX + labelWidth / 2 - 4, labelY - 12);
                    
                    ctx.restore();
                });
                
                plotIndex++;
            });

            // --- RENDER GRAPH INTERSECTIONS (where 2+ graphs meet) ---
            if (plotCommands.length > 1) {
                const intersectionsByPair = new Map<string, { x: number; y: number; formulas: string[] }[]>();
                
                // Find intersections between each pair of functions
                for (let i = 0; i < plotCommands.length; i++) {
                    for (let j = i + 1; j < plotCommands.length; j++) {
                        const formula1 = plotCommands[i].formula;
                        const formula2 = plotCommands[j].formula;
                        const pairKey = `${i}-${j}`;
                        
                        const intersections = findIntersections(formula1, formula2, bounds);
                        
                        if (intersections.length > 0) {
                            intersectionsByPair.set(pairKey, 
                                intersections.map(pt => ({
                                    x: pt.x,
                                    y: pt.y,
                                    formulas: [formula1, formula2]
                                }))
                            );
                        }
                    }
                }
                
                // Render intersection points
                intersectionsByPair.forEach((intersections, pairKey) => {
                    intersections.forEach((pt) => {
                        const p = engine.toPixels(pt.x, pt.y);
                        
                        // Draw larger circle for intersections to distinguish them
                        ctx.save();
                        ctx.fillStyle = 'rgba(255, 215, 0, 0.3)'; // Gold/yellow fill
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, 8, 0, 2 * Math.PI);
                        ctx.fill();
                        
                        // Gold border
                        ctx.strokeStyle = '#FFD700';
                        ctx.lineWidth = 3;
                        ctx.stroke();
                        
                        // Inner white circle for contrast
                        ctx.fillStyle = isPaper ? '#ffffff' : '#050B18';
                        ctx.beginPath();
                        ctx.arc(p.x, p.y, 4, 0, 2 * Math.PI);
                        ctx.fill();
                        
                        ctx.restore();
                        
                        // Draw intersection label
                        ctx.save();
                        ctx.font = 'bold 12px sans-serif';
                        
                        const labelText = `(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`;
                        const metrics = ctx.measureText(labelText);
                        const labelWidth = metrics.width + 10;
                        const labelHeight = 20;
                        
                        // Smart positioning to avoid overlap
                        let labelX = p.x - labelWidth / 2;
                        let labelY = p.y - 25;
                        
                        // Keep label on screen
                        if (labelX < 5) labelX = 5;
                        if (labelX + labelWidth > w - 5) labelX = w - labelWidth - 5;
                        if (labelY < 20) labelY = p.y + 20;
                        
                        // Draw background
                        ctx.fillStyle = '#FFD700';
                        ctx.fillRect(labelX - 5, labelY - 15, labelWidth, labelHeight);
                        
                        // Draw border
                        ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(labelX - 5, labelY - 15, labelWidth, labelHeight);
                        
                        // Draw text
                        ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'top';
                        ctx.fillText(labelText, labelX + labelWidth / 2 - 5, labelY - 13);
                        
                        ctx.restore();
                    });
                });
            }
        }
    };

    // --- INTERACTION HANDLERS ---
    
    // Click Detection for Visual-to-Text
    const handleCanvasClick = (e: React.MouseEvent) => {
        if (isDragging.current) return;
        if (!payload.onObjectClick) return;

        const rect = canvasRef.current!.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const engine = new GeometryEngine(dimensions.width, dimensions.height, bounds);

        for (const cmd of commands) {
            if (cmd.type === 'point' && cmd.coords) {
                const p = engine.toPixels(cmd.coords[0], cmd.coords[1]);
                const dist = Math.sqrt(Math.pow(p.x - mouseX, 2) + Math.pow(p.y - mouseY, 2));
                if (dist < 15) { 
                    payload.onObjectClick(cmd.label || cmd.name || 'Point', 'point');
                    return;
                }
            }
        }
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (isLocked) return; // Prevent dragging when locked
        isDragging.current = true;
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    };

    // FIX: Removed illegal nested hook. Using a ref for bounds to maintain stability across renders for throttle.
    const handleMouseMoveInteraction = useMemo(() => throttle((e: React.MouseEvent) => {
        if (isLocked) return; // Prevent panning when locked
        if (!isDragging.current || !lastMousePos.current) return;
        const dx = e.clientX - lastMousePos.current.x;
        const dy = e.clientY - lastMousePos.current.y;
        
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
            const currentBounds = boundsRef.current;
            const rangeX = currentBounds.maxX - currentBounds.minX;
            const rangeY = currentBounds.maxY - currentBounds.minY;
            // Use 80 as approximate padding used in engine
            const logicalDx = (dx / (dimensions.width - 80)) * rangeX; 
            const logicalDy = (dy / (dimensions.height - 80)) * rangeY;

            setBounds(prev => ({
                minX: prev.minX - logicalDx, maxX: prev.maxX - logicalDx,
                minY: prev.minY + logicalDy, maxY: prev.maxY + logicalDy
            }));
        }
        lastMousePos.current = { x: e.clientX, y: e.clientY };
    }, liteMode ? 60 : 30), [dimensions, liteMode, isLocked]); // removed bounds from dependency to keep throttle stable

    // Cleanup throttling on unmount
    useEffect(() => {
        return () => {
             if ((handleMouseMoveInteraction as any).cancel) {
                 (handleMouseMoveInteraction as any).cancel();
             }
        };
    }, [handleMouseMoveInteraction]);

    const handleMouseUp = () => {
        setTimeout(() => { isDragging.current = false; }, 50); 
        lastMousePos.current = null;
    };

    const handleWheel = (e: React.WheelEvent) => {
        if (isLocked) return; // Prevent zoom when locked
        e.preventDefault();
        e.stopPropagation();
        const rect = canvasRef.current!.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        // Smoother zoom in normal mode
        const zoomFactor = e.deltaY < 0 ? (liteMode ? 0.8 : 0.9) : (liteMode ? 1.2 : 1.1);
        handleZoomAtPoint(cx, cy, zoomFactor);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (isLocked) return; // Prevent keyboard pan/zoom when locked
        const panStepX = (bounds.maxX - bounds.minX) * 0.1;
        const panStepY = (bounds.maxY - bounds.minY) * 0.1;

        switch (e.key) {
            case 'ArrowLeft':
                setBounds(prev => ({ ...prev, minX: prev.minX - panStepX, maxX: prev.maxX - panStepX }));
                break;
            case 'ArrowRight':
                setBounds(prev => ({ ...prev, minX: prev.minX + panStepX, maxX: prev.maxX + panStepX }));
                break;
            case 'ArrowUp':
                setBounds(prev => ({ ...prev, minY: prev.minY + panStepY, maxY: prev.maxY + panStepY }));
                break;
            case 'ArrowDown':
                setBounds(prev => ({ ...prev, minY: prev.minY - panStepY, maxY: prev.maxY - panStepY }));
                break;
            case '+':
            case '=':
                handleZoomAtPoint(dimensions.width / 2, dimensions.height / 2, 0.9);
                break;
            case '-':
            case '_':
                handleZoomAtPoint(dimensions.width / 2, dimensions.height / 2, 1.1);
                break;
        }
    };

    const handleZoomAtPoint = (clientX: number, clientY: number, zoomFactor: number) => {
        const rangeX = bounds.maxX - bounds.minX;
        const rangeY = bounds.maxY - bounds.minY;
        const newRangeX = rangeX * zoomFactor;
        const newRangeY = rangeY * zoomFactor;
        const center = { x: (bounds.minX + bounds.maxX) / 2, y: (bounds.minY + bounds.maxY) / 2 };
        
        setBounds({
            minX: center.x - newRangeX / 2,
            maxX: center.x + newRangeX / 2,
            minY: center.y - newRangeY / 2,
            maxY: center.y + newRangeY / 2
        });
    };

    return (
        <div ref={containerRef} className={`relative w-full h-full flex items-center justify-center group/slate overflow-hidden ${bgClass}`}>
            <div className={`absolute inset-0 pointer-events-none ${isPaper ? 'bg-gradient-to-tr from-indigo-50/50 to-white' : 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent'}`}></div>
            
            <canvas 
                ref={canvasRef} 
                tabIndex={0}
                aria-label="Interactive Graphing Board. Use arrow keys to pan, plus and minus to zoom."
                onClick={handleCanvasClick}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMoveInteraction} 
                onMouseUp={handleMouseUp}
                onMouseLeave={() => { setHoverPos(null); handleMouseUp(); }}
                onWheel={handleWheel}
                onKeyDown={handleKeyDown}
                className={`w-full h-full ${isLocked ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'} z-10 block outline-none focus:ring-2 focus:ring-indigo-500/50`}
                style={{ touchAction: 'none' }}
            />
            
            <div className="absolute top-6 right-6 z-30 flex flex-col gap-2">
                {/* Grid toggle button disabled - now controlled via settings menu */}
                {/* <button onClick={() => setShowGrid(!showGrid)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 text-white" aria-label="Toggle Grid"><Icons.Grid /></button> */}
                <button onClick={() => setBounds(initialBounds)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 text-white" aria-label="Reset View"><Icons.Target /></button>
            </div>
        </div>
    );
};
