
import React, { useState, useEffect } from 'react';
import { Icons } from '../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { InteractiveCanvas } from './InteractiveCanvas';
import { Whiteboard } from './Whiteboard';
import { getSubjectConfig } from '../../registry/index';

// Specialized Renderers
import { LedgerRenderer } from './renderers/LedgerRenderer';
import { TraceTableRenderer } from './renderers/TraceTableRenderer';
import { XRayRenderer } from './renderers/XRayRenderer';
import { GraphRenderer } from './renderers/GraphRenderer';

interface SmartBoardProps {
    mode: string;
    data: any;
    subject?: string;
}

export const SmartBoard = ({ mode, data, subject }: SmartBoardProps) => {
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    
    const config = getSubjectConfig(subject || 'Mathematics');
    const boardTheme = config.visuals.theme;

    // React to unique IDs to provide learner feedback
    useEffect(() => {
        if (data && mode !== 'none') {
            setIsSyncing(true);
            const timer = setTimeout(() => setIsSyncing(false), 1000);
            return () => clearTimeout(timer);
        }
    }, [data?._id, mode]); 

    const renderContent = () => {
        const safeData = data || {};
        
        switch (mode) {
            case 'whiteboard':
                return <Whiteboard title={safeData.title} steps={safeData.steps} theme={boardTheme} subjectColor={config.visuals.primaryColor} />;
            case 'graph':
                if (safeData.svgData) return <GraphRenderer svgData={safeData.svgData} title={safeData.title} />;
                return <InteractiveCanvas data={{ ...safeData, isGraph: true, commands: safeData.geometryData?.commands || [] }} />;
            case 'geometry':
                return <InteractiveCanvas data={{ ...safeData, isGraph: safeData.geometryData?.isGraph ?? false, commands: safeData.geometryData?.commands || [] }} />;
            case 'ledger':
                return <LedgerRenderer title={safeData.title || "General Ledger"} debit={safeData.debit} credit={safeData.credit} />;
            case 'trace-table':
                return <TraceTableRenderer headers={safeData.headers} rows={safeData.rows} highlightedRow={safeData.highlightedRow} />;
            case 'x-ray':
                return <XRayRenderer title={safeData.title} imageUrl={safeData.imageUrl} hotspots={safeData.hotspots} />;
            default:
                return (
                    <div className="h-full flex flex-col items-center justify-center opacity-10 grayscale">
                        <Icons.Sparkle className="text-6xl mb-3" />
                        <p className="text-sm font-black uppercase tracking-widest">Awaiting Node Instruction</p>
                    </div>
                );
        }
    };

    return (
        <div className={`
            ${isFullscreen ? 'fixed inset-0 z-[100] m-0 rounded-none' : 'h-full w-full rounded-3xl md:rounded-4xl'}
            ${boardTheme === 'slate' ? 'bg-[#050914]' : 'bg-white'}
            border-2 border-gray-900/10 dark:border-white/5 shadow-xl overflow-hidden flex flex-col relative transition-all duration-700 ease-out
        `}>
            {/* Top Housing */}
            <div className={`
                border-b px-6 py-4 flex justify-between items-center shrink-0 transition-all duration-500 z-30
                ${boardTheme === 'slate' ? 'bg-[#0A1120] border-white/5' : 'bg-slate-50 border-gray-100'}
            `}>
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                        <motion.div 
                            animate={isSyncing ? { scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] } : {}}
                            className={`w-2.5 h-2.5 rounded-full ${isSyncing ? 'bg-indigo-500 shadow-glow' : mode === 'none' ? 'bg-gray-300' : 'bg-green-500'}`}
                        />
                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${boardTheme === 'slate' ? 'text-white/40' : 'text-gray-400'}`}>
                            {isSyncing ? 'Synchronizing' : mode === 'none' ? 'Node Idle' : `${mode.replace('-', ' ')} Live`}
                        </span>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setIsFullscreen(!isFullscreen)} className="p-2.5 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-all bg-white/5 rounded-xl border border-transparent hover:border-white/10">
                        {isFullscreen ? <Icons.X /> : <Icons.Layout />}
                    </button>
                </div>
            </div>

            {/* Content Core */}
            <div className="flex-1 overflow-hidden relative">
                <AnimatePresence mode="wait">
                    <motion.div 
                        key={data?._id || 'initial'}
                        initial={{ opacity: 0, scale: 0.99 }} 
                        animate={{ opacity: 1, scale: 1 }} 
                        exit={{ opacity: 0, scale: 1.01 }}
                        transition={{ type: "spring", stiffness: 260, damping: 20 }}
                        className="h-full w-full p-5 md:p-8"
                    >
                        {renderContent()}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Footer Status Bar */}
            <div className={`h-1 shrink-0 ${boardTheme === 'slate' ? 'bg-white/5' : 'bg-gray-100'}`}>
                <motion.div 
                    initial={{ width: 0 }} 
                    animate={{ width: isSyncing ? '100%' : '0%' }}
                    transition={{ duration: 1.0 }}
                    className="h-full bg-indigo-500 shadow-glow"
                />
            </div>
        </div>
    );
};
