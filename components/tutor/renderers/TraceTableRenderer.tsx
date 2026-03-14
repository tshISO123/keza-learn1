
import React from 'react';
import { motion } from 'framer-motion';

interface TraceTableProps {
    headers: string[];
    rows: (string | number)[][];
    highlightedRow?: number;
}

export const TraceTableRenderer = ({ headers = [], rows = [], highlightedRow = -1 }: TraceTableProps) => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-full flex flex-col bg-[#020617] rounded-3xl border border-white/10 shadow-2xl overflow-hidden font-mono"
        >
            <div className="p-4 bg-white/5 border-b border-white/10 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                    <span className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">Variable Execution Log</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500">I/O Sync: Active</span>
            </div>

            <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-[#0F172A] z-10">
                        <tr>
                            <th className="p-4 border-b border-white/10 text-[10px] font-black text-slate-400 uppercase tracking-widest">Iter</th>
                            {headers.map((h, i) => (
                                <th key={i} className="p-4 border-b border-white/10 text-[10px] font-black text-slate-300 uppercase tracking-widest">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {rows.map((row, ri) => (
                            <motion.tr 
                                key={ri}
                                initial={ri === rows.length - 1 ? { backgroundColor: 'rgba(245, 158, 11, 0.1)' } : {}}
                                animate={ri === rows.length - 1 ? { backgroundColor: 'transparent' } : {}}
                                className={`group hover:bg-white/5 transition-colors ${ri === highlightedRow ? 'bg-amber-500/10' : ''}`}
                            >
                                <td className="p-4 text-xs font-black text-slate-500">{ri + 1}</td>
                                {row.map((cell, ci) => (
                                    <td key={ci} className="p-4">
                                        <span className={`text-sm ${cell === 'true' ? 'text-green-400' : cell === 'false' ? 'text-red-400' : 'text-amber-400'}`}>
                                            {cell}
                                        </span>
                                    </td>
                                ))}
                            </motion.tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {rows.length === 0 && (
                <div className="flex-1 flex flex-col items-center justify-center opacity-20">
                    <i className="ph ph-terminal text-6xl mb-4 text-white"></i>
                    <p className="text-xs uppercase tracking-widest font-black text-white">Awaiting Logic Trace...</p>
                </div>
            )}
        </motion.div>
    );
};
