
import React, { useEffect, useRef, useState } from 'react';
import { Icons } from '../common/Icons';
import { GeometryEngine, Point } from '../../core/math/geometry';

interface DrawCommand {
    type: 'point' | 'line' | 'circle' | 'rect' | 'triangle' | 'plot' | 'text' | 'arc' | 'clear';
    coords?: number[];
    name?: string;
    start?: string | number[];
    end?: string | number[];
    radius?: number;
    vertex?: string; 
    formula?: string;
    label?: string;
    color?: string;
    isDashed?: boolean;
}

interface InteractiveCanvasProps {
    data: {
        title?: string;
        isGraph?: boolean;
        commands: DrawCommand[];
    };
}

export const InteractiveCanvas: React.FC<InteractiveCanvasProps> = ({ data }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [history, setHistory] = useState<DrawCommand[]>([]);
    const [replayIndex, setReplayIndex] = useState(-1);
    const anchors = useRef<Map<string, Point>>(new Map());

    const isGraph = data.isGraph ?? false;
    const bounds = isGraph 
        ? { minX: -10, maxX: 10, minY: -10, maxY: 10 } 
        : { minX: 0, maxX: 100, minY: 0, maxY: 100 };

    useEffect(() => {
        if (data?.commands) {
            // Logic: Learner demand usually triggers a fresh command set. 
            // If the command count is small or contains 'point', we often want to reset anchors.
            if (data.commands.length > 0) {
                anchors.current.clear();
                setHistory([...data.commands]);
            }
        }
    }, [data, data.commands]);

    useEffect(() => {
        setReplayIndex(history.length - 1);
    }, [history]);

    const draw = (ctx: CanvasRenderingContext2D, commands: DrawCommand[]) => {
        const width = ctx.canvas.width / window.devicePixelRatio;
        const height = ctx.canvas.height / window.devicePixelRatio;
        const engine = new GeometryEngine(width, height, bounds);

        ctx.clearRect(0, 0, width, height);

        if (isGraph) {
            ctx.strokeStyle = 'rgba(100, 116, 139, 0.15)';
            ctx.lineWidth = 1;
            for (let i = bounds.minX; i <= bounds.maxX; i++) {
                const v = engine.toPixels(i, 0);
                const h = engine.toPixels(0, i);
                ctx.beginPath(); ctx.moveTo(v.x, 0); ctx.lineTo(v.x, height); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, h.y); ctx.lineTo(width, h.y); ctx.stroke();
            }
            const origin = engine.toPixels(0, 0);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(origin.x, 0); ctx.lineTo(origin.x, height); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, origin.y); ctx.lineTo(width, origin.y); ctx.stroke();
        }

        commands.forEach((cmd) => {
            ctx.strokeStyle = cmd.color || (isGraph ? '#60A5FA' : '#818CF8');
            ctx.fillStyle = cmd.color || (isGraph ? '#60A5FA' : '#818CF8');
            ctx.lineWidth = 3;
            ctx.setLineDash(cmd.isDashed ? [5, 5] : []);

            const resolve = (input?: string | number[]): Point | null => {
                if (!input) return null;
                if (typeof input === 'string') return anchors.current.get(input) || null;
                return { x: input[0], y: input[1] };
            };

            switch (cmd.type) {
                case 'point':
                    if (cmd.coords) {
                        const p = { x: cmd.coords[0], y: cmd.coords[1] };
                        if (cmd.name) anchors.current.set(cmd.name, p);
                        const pix = engine.toPixels(p.x, p.y);
                        ctx.beginPath(); ctx.arc(pix.x, pix.y, 5, 0, Math.PI * 2); ctx.fill();
                        if (cmd.label || cmd.name) {
                            ctx.fillStyle = 'white'; ctx.font = 'black 12px Inter';
                            ctx.fillText(cmd.label || cmd.name || '', pix.x + 10, pix.y - 10);
                        }
                    }
                    break;
                case 'line':
                    const p1 = resolve(cmd.start);
                    const p2 = resolve(cmd.end);
                    if (p1 && p2) {
                        const pix1 = engine.toPixels(p1.x, p1.y);
                        const pix2 = engine.toPixels(p2.x, p2.y);
                        ctx.beginPath(); ctx.moveTo(pix1.x, pix1.y); ctx.lineTo(pix2.x, pix2.y); ctx.stroke();
                    }
                    break;
                case 'plot':
                    if (cmd.formula) {
                        ctx.beginPath();
                        let first = true;
                        for (let x = bounds.minX; x <= bounds.maxX; x += 0.05) {
                            const y = engine.evaluateFunction(cmd.formula, x);
                            const pix = engine.toPixels(x, y);
                            if (isNaN(pix.y)) continue;
                            if (first) ctx.moveTo(pix.x, pix.y); else ctx.lineTo(pix.x, pix.y);
                            first = false;
                        }
                        ctx.stroke();
                    }
                    break;
                case 'circle':
                    const center = resolve(cmd.start);
                    let radius = cmd.radius || 5;
                    if (center) {
                        const pixCenter = engine.toPixels(center.x, center.y);
                        const pixEdge = engine.toPixels(center.x + radius, center.y);
                        const radiusPx = Math.abs(pixEdge.x - pixCenter.x);
                        ctx.beginPath(); ctx.arc(pixCenter.x, pixCenter.y, radiusPx, 0, Math.PI * 2); ctx.stroke();
                    }
                    break;
                case 'text':
                    if (cmd.coords && cmd.label) {
                        const pix = engine.toPixels(cmd.coords[0], cmd.coords[1]);
                        ctx.fillStyle = 'white'; ctx.font = 'bold 14px Inter';
                        ctx.fillText(cmd.label, pix.x, pix.y);
                    }
                    break;
            }
        });
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);
        draw(ctx, history.slice(0, replayIndex + 1));
    }, [history, replayIndex, isGraph]);

    return (
        <div className="flex flex-col h-full w-full bg-[#030712] rounded-[32px] overflow-hidden border border-white/5 shadow-2xl relative group">
            <div className="absolute top-6 left-8 z-10 flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${isGraph ? 'bg-blue-500 shadow-glow-blue' : 'bg-indigo-500 shadow-glow'} animate-pulse`}></div>
                <span className="text-[10px] font-black text-white/50 uppercase tracking-[0.4em]">{data.title || (isGraph ? "Function Core" : "Geometric Logic")}</span>
            </div>

            <canvas ref={canvasRef} className="flex-1 w-full h-full cursor-crosshair opacity-90" style={{ width: '100%', height: '100%' }} />

            <div className="absolute bottom-8 inset-x-8 flex items-center gap-6 bg-black/60 backdrop-blur-2xl p-5 rounded-[28px] border border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-y-2 group-hover:translate-y-0">
                <button onClick={() => setReplayIndex(prev => Math.max(-1, prev - 1))} className="p-2.5 text-white/40 hover:text-white transition-colors bg-white/5 rounded-xl"><Icons.ChevronLeft /></button>
                <div className="flex-1 flex flex-col gap-2.5">
                    <div className="flex justify-between items-center px-1">
                        <span className="text-[9px] font-black text-white/30 uppercase tracking-[0.2em]">Logic Playback</span>
                        <span className="text-[9px] font-mono text-indigo-400 font-bold">{replayIndex + 1} / {history.length}</span>
                    </div>
                    <input type="range" min="-1" max={history.length - 1} value={replayIndex} onChange={(e) => setReplayIndex(parseInt(e.target.value))} className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-indigo-500" />
                </div>
                <button onClick={() => setReplayIndex(prev => Math.min(history.length - 1, prev + 1))} className="p-2.5 text-white/40 hover:text-white transition-colors bg-white/5 rounded-xl"><Icons.ChevronRight /></button>
            </div>
        </div>
    );
};
