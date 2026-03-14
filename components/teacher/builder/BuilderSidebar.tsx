
import React from 'react';
import { Icons } from '../../common/Icons';
import { Module } from '../../../types';
import { motion } from 'framer-motion';

interface BuilderSidebarProps {
    courseTitle: string;
    modules: Module[];
    activeModuleId: string | null;
    onSelectModule: (id: string | null) => void;
    onAddModule: () => void;
}

export const BuilderSidebar = ({ courseTitle, modules, activeModuleId, onSelectModule, onAddModule }: BuilderSidebarProps) => {
    return (
        <div className="w-full h-full flex flex-col bg-white dark:bg-[#0B1120] border-r border-slate-200/80 dark:border-white/5">
            <div className="p-6 border-b border-slate-200/70 dark:border-white/5">
                <h3 className="text-[11px] font-semibold text-slate-500 uppercase tracking-[0.2em] mb-2">Course Structure</h3>
                <p className="text-[11px] text-slate-400">Each module maps to a mastery topic.</p>
                
                {/* Course Root Item */}
                <button 
                    onClick={() => onSelectModule(null)}
                    className={`w-full text-left p-4 rounded-2xl flex items-center gap-3 transition-all border ${
                        activeModuleId === null 
                            ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                            : 'bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-300 border-transparent hover:border-slate-200 dark:hover:border-white/10'
                    }`}
                >
                    <Icons.Layout className="text-lg shrink-0" />
                    <span className="font-semibold text-sm truncate">{courseTitle || 'Untitled Course'}</span>
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
                {modules.map((mod, idx) => (
                    <button 
                        key={mod.id}
                        onClick={() => onSelectModule(mod.id)}
                        className={`w-full text-left p-3.5 rounded-2xl flex items-start gap-3 transition-all border ${
                            activeModuleId === mod.id 
                                ? 'bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white' 
                                : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-white/5 text-slate-500 dark:text-slate-400'
                        }`}
                    >
                        <div className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-semibold shrink-0 ${
                            activeModuleId === mod.id ? 'bg-white text-slate-900' : 'bg-slate-100 dark:bg-white/10 text-slate-500'
                        }`}>
                            {idx + 1}
                        </div>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold truncate leading-tight">
                                {mod.title || 'Untitled Module'}
                            </p>
                            <p className="text-[11px] opacity-70 mt-0.5">{(mod.items || []).length} items</p>
                        </div>
                    </button>
                ))}
            </div>

            <div className="p-4 border-t border-slate-200/70 dark:border-white/5">
                <button 
                    onClick={onAddModule}
                    className="w-full py-3 border border-dashed border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-center gap-2 text-slate-400 hover:text-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-all font-semibold text-xs uppercase tracking-wide"
                >
                    <Icons.Plus /> Add Module
                </button>
            </div>
        </div>
    );
};
