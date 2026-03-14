
import React from 'react';
import { motion } from 'framer-motion';
import { Icons } from '../../common/Icons';

interface IntuitionHUDProps {
    title: string;
    onBack: () => void;
    status: string;
}

export const IntuitionHUD = ({ title, onBack, status }: IntuitionHUDProps) => {
    return (
        <div className="w-full h-20 flex items-center justify-between px-6 lg:px-10 border-b border-slate-200 bg-white">
            <div className="flex items-center gap-6">
                <button 
                    onClick={onBack}
                    className="p-3 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-900 transition-all border border-slate-100 active:scale-95 group"
                >
                    <Icons.ArrowLeft className="group-hover:-translate-x-0.5 transition-transform" />
                </button>
                <div className="h-8 w-px bg-slate-200"></div>
                <div className="flex flex-col justify-center">
                    <div className="flex items-center gap-2 mb-0.5">
                        <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.5 }} className={`w-1.5 h-1.5 rounded-full ${status === 'thinking' ? 'bg-amber-500' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]'}`}></motion.div>
                        <span className="text-[9px] font-black uppercase tracking-[0.3em] text-indigo-600">System Status</span>
                    </div>
                    <h2 className="text-lg font-display font-bold tracking-tight text-slate-900">{title}</h2>
                </div>
            </div>

            <div className="flex items-center gap-4">
                <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-lg border border-slate-100 shadow-sm">
                    <Icons.MagicWand className="text-indigo-500 text-xs" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Smart View</span>
                </div>
            </div>
        </div>
    );
};
