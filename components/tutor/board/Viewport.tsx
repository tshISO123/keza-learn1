
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from '../../common/Icons';
import { getRendererForMode, getEmptyState, BoardPayload } from './BoardRegistry';

interface ViewportProps {
    payload: BoardPayload;
    subject?: string;
    angleMode?: 'radians' | 'degrees';
    hideHud?: boolean;
    // New Props for Bi-Directional Interaction
    onObjectClick?: (id: string, label: string) => void;
    highlightedId?: string | null;
    showGrid?: boolean;
    showAxes?: boolean;
    showLabels?: boolean;
    showCriticalPoints?: boolean;
}

export const Viewport: React.FC<ViewportProps> = ({ payload, subject, angleMode = 'radians', hideHud = false, onObjectClick, highlightedId, showGrid, showAxes, showLabels, showCriticalPoints }) => {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    
    const data = payload.data || {};
    const mode = payload.mode || (data.mode as any) || 'none';
    const Renderer = getRendererForMode(mode);
    const theme = payload.theme || 'slate';

    // Enhance payload with interaction handlers, angleMode, and feature toggles
    const interactivePayload: BoardPayload = {
        ...payload,
        angleMode,
        onObjectClick,
        highlightedId,
        showGrid: showGrid ?? payload.showGrid ?? true,
        showAxes: showAxes ?? payload.showAxes ?? true,
        showLabels: showLabels ?? payload.showLabels ?? true,
        showCriticalPoints: showCriticalPoints ?? (payload as any).showCriticalPoints ?? true
    };

    // Support for comparison/multi-pane mode
    const isMultiPane = mode === 'multi' && data.panes && Array.isArray(data.panes);

    useEffect(() => {
        if (mode !== 'none') {
            setIsUpdating(true);
            const timer = setTimeout(() => setIsUpdating(false), 800);
            return () => clearTimeout(timer);
        }
    }, [payload.data, mode]);

    return (
        <div className={`
            relative h-full w-full flex flex-col transition-all duration-300 ease-out overflow-hidden
            ${hideHud ? 'rounded-none' : (isFullscreen ? 'fixed inset-0 z-[100] m-0 rounded-none' : 'rounded-[48px] shadow-2xl')}
            ${hideHud ? 'bg-white' : (theme === 'slate' ? 'bg-[#050B18]' : 'bg-[#FAF9F6]')}
            ${hideHud ? 'border-0' : 'border-[1px] border-white/5'}
        `}>
            {/* Ambient Background Glows - Only when HUD visible */}
            {!hideHud && theme === 'slate' && (
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-[-10%] right-[-10%] w-1/2 h-1/2 bg-blue-600/10 blur-[120px] rounded-full animate-pulse-slow"></div>
                    <div className="absolute bottom-[-10%] left-[-10%] w-1/2 h-1/2 bg-indigo-600/10 blur-[120px] rounded-full animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
                </div>
            )}

            {/* Glassmorphic HUD - Only when not hidden */}
            {!hideHud && (
                <header className={`
                    absolute top-3 sm:top-4 md:top-6 inset-x-3 sm:inset-x-4 md:inset-x-6 h-12 sm:h-14 md:h-16 z-50 flex items-center justify-between px-4 sm:px-5 md:px-6
                    backdrop-blur-2xl rounded-2xl border transition-all duration-500
                    ${theme === 'slate' 
                        ? 'bg-white/5 border-white/10 shadow-xl' 
                        : 'bg-white/60 border-slate-200 shadow-lg'
                    }
                `}>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <motion.div 
                                animate={isUpdating ? { scale: [1, 1.3, 1], opacity: [0.5, 1, 0.5] } : {}}
                                className={`w-2.5 h-2.5 rounded-full ${mode === 'none' ? 'bg-slate-400' : 'bg-green-400 shadow-[0_0_12px_rgba(74,222,128,0.5)]'}`}
                            />
                        </div>
                        <div className="flex flex-col">
                            <span className={`text-[9px] font-black uppercase tracking-[0.3em] ${theme === 'slate' ? 'text-white/40' : 'text-slate-400'}`}>
                                {isMultiPane ? 'Comparison Node active' : 'Node Interface v3.0'}
                            </span>
                            <span className={`text-xs font-bold ${theme === 'slate' ? 'text-white' : 'text-slate-900'}`}>
                                {payload.title || subject || 'Interactive Workspace'}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setIsFullscreen(!isFullscreen)}
                            className={`p-2 rounded-xl transition-all ${theme === 'slate' ? 'hover:bg-white/10 text-white/40 hover:text-white' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-900'}`}
                        >
                            {isFullscreen ? <Icons.X /> : <Icons.Layout />}
                        </button>
                    </div>
                </header>
            )}

            {/* Render Area - Clean with no padding when HUD hidden */}
            <main className={`flex-1 relative z-10 ${hideHud ? 'p-0' : 'pb-4 sm:pb-6 md:pb-8 px-4 sm:px-6 md:px-8'} ${hideHud ? 'pt-0' : (isFullscreen ? 'pt-16 sm:pt-20 md:pt-24' : 'pt-16 sm:pt-20 md:pt-24')}`}>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={`${mode}-${payload.title}-${payload.data?._ts}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="h-full w-full"
                    >
                        {isMultiPane ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 h-full gap-6">
                                {data.panes.map((pane: any, i: number) => {
                                    const SubRenderer = getRendererForMode(pane.mode);
                                    return (
                                        <div key={i} className="h-full w-full rounded-3xl overflow-hidden border border-white/10 shadow-lg relative">
                                            {SubRenderer ? <SubRenderer payload={{ ...interactivePayload, data: pane, mode: pane.mode }} /> : getEmptyState()}
                                            <div className="absolute top-4 right-4 text-[8px] font-black text-white/30 uppercase tracking-widest bg-black/40 px-2 py-1 rounded-lg backdrop-blur-md">Pane {i + 1}</div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            Renderer ? <Renderer payload={interactivePayload} /> : getEmptyState()
                        )}
                    </motion.div>
                </AnimatePresence>
            </main>

            {/* Sync Progress Bar - Hidden when HUD hidden */}
            {!hideHud && (
                <div className="absolute bottom-0 inset-x-0 h-1 overflow-hidden pointer-events-none opacity-40">
                    <AnimatePresence>
                        {isUpdating && (
                            <motion.div 
                                initial={{ x: '-100%' }} animate={{ x: '100%' }}
                                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                className="h-full w-full bg-gradient-to-r from-transparent via-indigo-500 to-transparent"
                            />
                        )}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
};
