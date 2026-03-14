
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from '../../common/Icons';

interface Hotspot {
    x: number;
    y: number;
    label: string;
    info: string;
    color?: string;
}

interface XRayProps {
    title: string;
    imageUrl: string;
    hotspots: Hotspot[];
}

export const XRayRenderer = ({ title, imageUrl, hotspots = [] }: XRayProps) => {
    const [activeProbe, setActiveProbe] = useState<Hotspot | null>(null);

    return (
        <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-full flex flex-col bg-[#0B1120] rounded-[40px] border border-white/10 shadow-2xl overflow-hidden relative group"
        >
            {/* HUD Overlay */}
            <div className="absolute top-6 left-8 z-20">
                <h3 className="text-2xl font-display font-black text-white leading-none uppercase tracking-tight">{title}</h3>
                <div className="flex items-center gap-2 mt-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></div>
                    <span className="text-[10px] font-black text-cyan-400/60 uppercase tracking-[0.3em]">X-Ray Inspection Active</span>
                </div>
            </div>

            <div className="absolute top-6 right-8 z-20 flex gap-2">
                <div className="px-3 py-1 bg-white/5 backdrop-blur-md rounded-lg border border-white/10 text-[9px] font-black text-white uppercase tracking-widest">
                    Zoom: 1.0x
                </div>
            </div>

            {/* Main Stage */}
            <div className="flex-1 relative flex items-center justify-center p-12 overflow-hidden">
                <div className="relative w-full h-full max-w-2xl max-h-[500px]">
                    {imageUrl ? (
                        <img 
                            src={imageUrl} 
                            alt={title} 
                            className="w-full h-full object-contain mix-blend-screen opacity-80"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-white/5 rounded-3xl">
                            <Icons.Sparkle className="text-white/10 text-6xl" />
                        </div>
                    )}

                    {/* Interactive Hotspots */}
                    {hotspots.map((spot, i) => (
                        <motion.button
                            key={i}
                            whileHover={{ scale: 1.2 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => setActiveProbe(spot)}
                            style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                            className="absolute w-8 h-8 -ml-4 -mt-4 flex items-center justify-center z-30 group"
                        >
                            <div className={`w-full h-full rounded-full border-2 animate-ping absolute ${spot.color || 'border-cyan-400'}`}></div>
                            <div className={`w-3 h-3 rounded-full relative ${spot.color || 'bg-cyan-400'} shadow-glow`}></div>
                            <span className="absolute top-10 whitespace-nowrap bg-black/80 backdrop-blur-md px-2 py-1 rounded text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-opacity uppercase tracking-widest border border-white/10">
                                {spot.label}
                            </span>
                        </motion.button>
                    ))}
                </div>
            </div>

            {/* Detail Drawer */}
            <AnimatePresence>
                {activeProbe && (
                    <motion.div 
                        initial={{ y: 200, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        exit={{ y: 200, opacity: 0 }}
                        className="absolute bottom-6 left-6 right-6 p-6 bg-[#0F172A]/95 backdrop-blur-xl rounded-[32px] border border-white/10 shadow-2xl z-40"
                    >
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${activeProbe.color || 'bg-cyan-500/20 text-cyan-400'}`}>
                                    <Icons.MagicWand />
                                </div>
                                <div>
                                    <h4 className="text-lg font-black text-white uppercase tracking-tight">{activeProbe.label}</h4>
                                    <p className="text-[10px] font-black text-cyan-400/50 uppercase tracking-widest">Inspection Result</p>
                                </div>
                            </div>
                            <button onClick={() => setActiveProbe(null)} className="p-2 hover:bg-white/5 rounded-full text-slate-500"><Icons.X /></button>
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed font-medium">{activeProbe.info}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Scanning Line Animation */}
            <motion.div 
                animate={{ top: ['0%', '100%'] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                className="absolute left-0 right-0 h-px bg-cyan-500/20 shadow-[0_0_20px_rgba(34,211,238,0.5)] z-10 pointer-events-none"
            />
        </motion.div>
    );
};
