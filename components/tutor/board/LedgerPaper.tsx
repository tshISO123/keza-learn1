
import React from 'react';
import { motion } from 'framer-motion';
// Fix: Added missing import for BoardPayload to resolve interface resolution errors.
import { BoardPayload } from './BoardRegistry';

export const LedgerPaper: React.FC<{ payload: BoardPayload }> = ({ payload }) => {
    const { debit = [], credit = [] } = payload.data || {};
    
    return (
        <div className="h-full w-full p-8 md:p-12 relative flex flex-col pt-24">
            <div className="absolute inset-0 bg-[radial-gradient(#d1d5db_1px,transparent_1px)] [background-size:24px_24px] opacity-20"></div>
            
            <div className="flex-1 bg-white rounded-xl shadow-inner border border-slate-200 overflow-hidden flex flex-col relative">
                {/* Horizontal Paper Lines */}
                <div className="absolute inset-0 pointer-events-none flex flex-col">
                    {Array.from({ length: 40 }).map((_, i) => (
                        <div key={i} className="h-10 border-b border-blue-100/50 w-full shrink-0"></div>
                    ))}
                </div>

                <div className="flex-1 flex relative z-10">
                    {/* Debit Column */}
                    <div className="flex-1 border-r border-red-200/50 flex flex-col">
                        <div className="h-12 bg-slate-50 border-b border-slate-200 flex items-center justify-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Debit (Dr)</span>
                        </div>
                        <div className="p-4 space-y-4">
                            {debit.map((item: any, i: number) => (
                                <motion.div 
                                    initial={{ x: -10, opacity: 0 }} 
                                    animate={{ x: 0, opacity: 1 }} 
                                    transition={{ delay: i * 0.1 }}
                                    key={i} 
                                    className="flex justify-between items-baseline group"
                                >
                                    <span className="text-[10px] font-mono text-slate-300 w-12">{item.date}</span>
                                    <span className="flex-1 px-4 text-sm font-medium text-slate-700 truncate">{item.desc}</span>
                                    <span className="font-bold text-emerald-600 text-sm">R {item.amount.toLocaleString()}</span>
                                </motion.div>
                            ))}
                        </div>
                    </div>

                    {/* Credit Column */}
                    <div className="flex-1 flex flex-col">
                        <div className="h-12 bg-slate-50 border-b border-slate-200 flex items-center justify-center">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Credit (Cr)</span>
                        </div>
                        <div className="p-4 space-y-4">
                            {credit.map((item: any, i: number) => (
                                <motion.div 
                                    initial={{ x: 10, opacity: 0 }} 
                                    animate={{ x: 0, opacity: 1 }} 
                                    transition={{ delay: i * 0.1 }}
                                    key={i} 
                                    className="flex justify-between items-baseline"
                                >
                                    <span className="text-[10px] font-mono text-slate-300 w-12">{item.date}</span>
                                    <span className="flex-1 px-4 text-sm font-medium text-slate-700 truncate">{item.desc}</span>
                                    <span className="font-bold text-red-600 text-sm">R {item.amount.toLocaleString()}</span>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Signature Area */}
            <div className="mt-6 flex justify-end opacity-20 italic font-serif text-slate-400">
                Thandi, Keza Accountant.
            </div>
        </div>
    );
};
