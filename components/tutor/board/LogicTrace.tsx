
import React from 'react';
import { motion } from 'framer-motion';
// Fix: Added missing import for BoardPayload to resolve interface resolution errors.
import { BoardPayload } from './BoardRegistry';

export const LogicTrace: React.FC<{ payload: BoardPayload }> = ({ payload }) => {
    const { headers = [], rows = [], highlightedRow = -1 } = payload.data || {};

    return (
        <div className="h-full w-full p-8 md:p-12 relative flex flex-col pt-24 font-mono">
            <div className="flex-1 bg-[#010409] rounded-2xl border border-white/10 shadow-2xl overflow-hidden flex flex-col">
                <div className="h-10 bg-white/5 border-b border-white/5 px-6 flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500/50"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/50"></div>
                    <span className="ml-4 text-[9px] font-black text-white/20 uppercase tracking-widest">variable_trace.bin</span>
                </div>

                <div className="flex-1 overflow-auto custom-scrollbar p-6">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="text-white/30 text-[10px] uppercase tracking-widest">
                                <th className="pb-4 font-black">Line</th>
                                {headers.map((h: string) => <th key={h} className="pb-4 font-black">{h}</th>)}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {rows.map((row: any[], ri: number) => (
                                <motion.tr 
                                    initial={{ opacity: 0, x: -5 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    key={ri} 
                                    className={`group ${ri === highlightedRow ? 'bg-amber-500/10' : ''}`}
                                >
                                    <td className="py-3 text-[10px] font-black text-white/20">{ri + 1}</td>
                                    {row.map((cell, ci) => (
                                        <td key={ci} className="py-3 pr-4">
                                            <span className={`text-sm ${
                                                typeof cell === 'number' ? 'text-blue-400' :
                                                cell === 'true' ? 'text-green-400' :
                                                cell === 'false' ? 'text-red-400' :
                                                'text-amber-400 font-bold'
                                            }`}>
                                                {String(cell)}
                                            </span>
                                        </td>
                                    ))}
                                </motion.tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {/* Console Log Area */}
                <div className="h-24 bg-black/40 border-t border-white/5 p-4 flex flex-col gap-1 overflow-hidden">
                    <div className="flex items-center gap-2">
                        <span className="text-green-500 text-[10px] font-black">READY</span>
                        <span className="h-[1px] flex-1 bg-white/5"></span>
                    </div>
                    <p className="text-[10px] text-white/40 leading-relaxed italic">
                        [Thandi: Logic engine confirmed correct state for iteration {rows.length}. Observe the change in {headers[0] || 'vars'}.]
                    </p>
                </div>
            </div>
        </div>
    );
};
