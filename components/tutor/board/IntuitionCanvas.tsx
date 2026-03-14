
import React, { useMemo, useRef, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GeometryEngine } from '../../../core/math/geometry';
import { LatexRenderer } from '../../common/Renderers';
import { Icons } from '../../common/Icons';

interface IntuitionCanvasProps {
    scene: any;
    currentTime: number;
    highlightedId?: string | null;
}

export const IntuitionCanvas = ({ scene, currentTime, highlightedId }: IntuitionCanvasProps) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const [activeTooltip, setActiveTooltip] = useState<{ id: string, label: string, info: string, x: number, y: number } | null>(null);

    useEffect(() => {
        const update = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, []);

    // Graph bounds: Default Cartesian or Custom from Scene
    const bounds = useMemo(() => 
        scene?.bounds || { minX: -8, maxX: 8, minY: -6, maxY: 10 }, 
    [scene]);

    const engine = useMemo(() => 
        new GeometryEngine(dimensions.width, dimensions.height, bounds), 
    [dimensions, bounds]);

    const activeStepIndex = useMemo(() => {
        if (!scene?.steps) return -1;
        let elapsed = 0;
        for (let i = 0; i < scene.steps.length; i++) {
            const step = scene.steps[i];
            if (currentTime >= elapsed && currentTime <= elapsed + step.duration) {
                return i;
            }
            elapsed += step.duration;
        }
        return scene.steps.length - 1;
    }, [scene, currentTime]);

    const activeStep = scene?.steps?.[activeStepIndex] || null;

    const handleObjectClick = (obj: any, e: React.MouseEvent) => {
        e.stopPropagation();
        const pos = obj.type === 'plot' 
            ? engine.toPixels(0, engine.evaluateFunction(obj.latex, 0) || 0)
            : engine.toPixels(obj.coords?.[0] ?? 0, obj.coords?.[1] ?? 0);
            
        setActiveTooltip({
            id: obj.id,
            label: obj.label || obj.id,
            info: obj.logicNote || `Fundamental component of the ${scene.title} sequence.`,
            x: pos.x,
            y: pos.y
        });
    };

    /**
     * Generates SVG path data for a mathematical function string (e.g. "x^2")
     * Fixed point count ensures smooth morphing between different functions.
     */
    const generatePlotPath = (formula: string) => {
        let d = "";
        const points = 500; // High resolution for smooth curves
        const step = (bounds.maxX - bounds.minX) / points;
        
        for (let i = 0; i <= points; i++) {
            const x = bounds.minX + (i * step);
            const y = engine.evaluateFunction(formula, x);
            
            // Skip invalid or infinite values to prevent SVG errors
            if (isNaN(y) || !isFinite(y)) continue;

            // Clamp visually huge values to prevent rendering glitches
            // We clamp slightly outside viewport so lines appear to go off-screen cleanly
            const clampedY = Math.max(bounds.minY - 10, Math.min(bounds.maxY + 10, y));
            
            const pos = engine.toPixels(x, clampedY);
            
            // Handle discontinuities (like 1/x asymptote)
            // If the jump in Y pixels is too large between steps, move instead of line
            // Not strictly needed for sin/cos/poly, but good for robustness
            
            if (i === 0) {
                d += `M ${pos.x.toFixed(1)} ${pos.y.toFixed(1)}`;
            } else {
                d += ` L ${pos.x.toFixed(1)} ${pos.y.toFixed(1)}`;
            }
        }
        return d;
    };

    // Helper for Trig Ticks
    const renderTrigTicks = () => {
        if (bounds.maxX <= 20) return null; // Assume standard cartesian if range is small
        
        const ticks = [];
        for (let x = 0; x <= bounds.maxX; x += 90) {
            const pos = engine.toPixels(x, 0);
            ticks.push(
                <g key={`tick-${x}`}>
                    <line x1={pos.x} y1={pos.y - 4} x2={pos.x} y2={pos.y + 4} stroke="#94a3b8" strokeWidth={1.5} />
                    <text x={pos.x} y={pos.y + 20} textAnchor="middle" className="text-[10px] font-medium fill-slate-400">{x}°</text>
                </g>
            );
        }
        // Negatives
        for (let x = -90; x >= bounds.minX; x -= 90) {
            const pos = engine.toPixels(x, 0);
            ticks.push(
                <g key={`tick-${x}`}>
                    <line x1={pos.x} y1={pos.y - 4} x2={pos.x} y2={pos.y + 4} stroke="#94a3b8" strokeWidth={1.5} />
                    <text x={pos.x} y={pos.y + 20} textAnchor="middle" className="text-[10px] font-medium fill-slate-400">{x}°</text>
                </g>
            );
        }
        return ticks;
    };

    if (!scene) {
        return (
            <div className="flex flex-col items-center justify-center opacity-20">
                <div className="relative">
                    <Icons.Sparkle className="text-[120px] mb-8 text-indigo-500 animate-pulse-slow" />
                    <div className="absolute inset-0 bg-indigo-500/10 blur-[60px] rounded-full"></div>
                </div>
                <p className="text-lg font-black uppercase tracking-[0.5em] text-indigo-900/60">Awaiting Simulation Protocol</p>
            </div>
        );
    }

    return (
        <div 
            ref={containerRef} 
            className="w-full h-full relative flex items-center justify-center overflow-hidden cursor-default bg-white"
            onClick={() => setActiveTooltip(null)}
        >
            {/* Paper Grid Background */}
            <div className="absolute inset-0 pointer-events-none">
                {/* Dynamic Axes based on bounds */}
                {bounds.minX <= 0 && bounds.maxX >= 0 && (
                    <div 
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-900/10" 
                        style={{ left: `${engine.toPixels(0, 0).x}px` }}
                    />
                )}
                {bounds.minY <= 0 && bounds.maxY >= 0 && (
                    <div 
                        className="absolute left-0 right-0 h-0.5 bg-slate-900/10" 
                        style={{ top: `${engine.toPixels(0, 0).y}px` }}
                    />
                )}
                <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#3b82f6_1px,transparent_1px),linear-gradient(to_bottom,#3b82f6_1px,transparent_1px)] [background-size:20px_20px]"></div>
            </div>

            {/* Main Stage */}
            <svg 
                className="absolute inset-0 w-full h-full z-10 overflow-visible"
                viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
            >
                {/* Render Trig Ticks if applicable */}
                {renderTrigTicks()}

                <AnimatePresence mode="popLayout">
                    {/* 1. RENDER CALLOUT LINES */}
                    {activeStep?.objects?.filter((o: any) => o.type === 'formula' && o.anchor).map((obj: any) => {
                        const start = engine.toPixels(obj.coords[0], obj.coords[1]);
                        const end = engine.toPixels(obj.anchor[0], obj.anchor[1]);
                        return (
                            <motion.line
                                key={`callout-${obj.id}`}
                                x1={start.x} y1={start.y}
                                x2={end.x} y2={end.y}
                                stroke={obj.color || "#94a3b8"}
                                strokeWidth={1}
                                strokeDasharray="2 2"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 0.6 }}
                                exit={{ opacity: 0 }}
                            />
                        );
                    })}

                    {/* 2. RENDER GEOMETRY & PLOTS */}
                    {activeStep?.objects?.filter((o: any) => o.type !== 'formula').map((obj: any) => {
                        const isPlot = obj.type === 'plot';
                        const path = isPlot ? generatePlotPath(obj.latex) : engine.generatePath(obj.type, obj);
                        const isHighlighted = highlightedId === obj.id;
                        const color = obj.color || "#1e293b"; 
                        const opacity = obj.opacity ?? 1;
                        
                        return (
                            <motion.path
                                key={obj.id}
                                // IMPORTANT: 'd' is animated directly for smooth morphing if the ID stays the same
                                animate={{ 
                                    d: path,
                                    pathLength: 1, 
                                    opacity: 1,
                                    stroke: color,
                                    scale: isHighlighted ? 1.01 : 1,
                                    fillOpacity: isPlot ? 0 : opacity
                                }}
                                initial={{ pathLength: 0, opacity: 0 }}
                                exit={{ opacity: 0 }}
                                
                                strokeWidth={isHighlighted ? 5 : (obj.strokeWidth || 3)}
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeDasharray={obj.isDashed ? "6 6" : "0 0"}
                                transition={{ 
                                    d: { duration: 1.2, ease: "easeInOut" }, // Morph duration
                                    default: { duration: 0.5 }
                                }}
                                className="cursor-pointer pointer-events-auto hover:opacity-80"
                                onClick={(e) => handleObjectClick(obj, e)}
                            />
                        );
                    })}
                </AnimatePresence>
            </svg>

            {/* 3. FORMULAS LAYER */}
            <div className="absolute inset-0 z-20 pointer-events-none">
                <AnimatePresence mode="popLayout">
                    {activeStep?.objects?.filter((o: any) => o.type === 'formula').map((obj: any) => {
                        const pos = engine.toPixels(obj.coords?.[0] ?? 0, obj.coords?.[1] ?? 0);
                        const isHighlighted = highlightedId === obj.id;
                        const color = obj.color || '#0f172a';

                        return (
                            <motion.div
                                key={obj.id}
                                layoutId={obj.id}
                                style={{
                                    position: 'absolute',
                                    left: pos.x,
                                    top: pos.y,
                                    transform: 'translate(-50%, -50%)',
                                    zIndex: isHighlighted ? 50 : 20,
                                    textShadow: "0 0 10px white, 0 0 5px white, 0 0 2px white" 
                                }}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ 
                                    opacity: 1, 
                                    scale: isHighlighted ? 1.15 : 1,
                                    left: pos.x,
                                    top: pos.y
                                }}
                                exit={{ opacity: 0, scale: 1.2 }}
                                transition={{ type: "spring", stiffness: 100, damping: 15 }}
                                className="pointer-events-auto cursor-help group select-none"
                                onClick={(e) => handleObjectClick(obj, e)}
                            >
                                <div className={`
                                    text-lg md:text-2xl font-serif italic font-bold whitespace-nowrap 
                                    px-3 py-1.5 bg-white/40 backdrop-blur-sm rounded-xl border border-white/20
                                    transition-all duration-300
                                    ${isHighlighted ? 'scale-105' : ''}
                                `}>
                                    <div style={{ color: color }}>
                                        <LatexRenderer content={obj.latex || ''} />
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>
            </div>

            {/* Polished Tooltip */}
            <AnimatePresence>
                {activeTooltip && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 15 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        style={{ 
                            left: activeTooltip.x, 
                            top: activeTooltip.y - 100,
                            transform: 'translateX(-50%)'
                        }}
                        className="absolute z-[100] w-72 bg-white/95 backdrop-blur-xl border border-slate-200 p-5 rounded-[20px] shadow-2xl pointer-events-auto"
                    >
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-indigo-500">Info</span>
                            <div className="h-px bg-slate-100 flex-1"></div>
                        </div>
                        <h4 className="text-base font-black text-slate-900 mb-1 leading-tight">{activeTooltip.label}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed font-medium">"{activeTooltip.info}"</p>
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-white border-r border-b border-slate-200 rotate-45"></div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
