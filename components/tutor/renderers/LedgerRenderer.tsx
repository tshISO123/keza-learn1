
import React from 'react';
import { motion } from 'framer-motion';

interface LedgerItem {
    date: string;
    desc: string;
    amount: number;
}

interface LedgerProps {
    title: string;
    debit: LedgerItem[];
    credit: LedgerItem[];
}

export const LedgerRenderer = ({ title, debit = [], credit = [] }: LedgerProps) => {
    const totalDebit = debit.reduce((sum, item) => sum + item.amount, 0);
    const totalCredit = credit.reduce((sum, item) => sum + item.amount, 0);
    const balance = totalDebit - totalCredit;

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-full flex flex-col bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden font-sans text-slate-800"
        >
            <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                <h3 className="text-xl font-black uppercase tracking-tight font-display">{title}</h3>
                <div className="flex gap-4">
                    <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase">Debit Total</p>
                        <p className="text-sm font-bold text-emerald-600">R {totalDebit.toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase">Credit Total</p>
                        <p className="text-sm font-bold text-red-600">R {totalCredit.toLocaleString()}</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                {/* Debit Column */}
                <div className="flex-1 border-r-2 border-slate-300 flex flex-col">
                    <div className="bg-slate-100 p-2 text-center text-[10px] font-black uppercase border-b border-slate-200 tracking-widest">Debit (Dr)</div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                        {debit.map((item, i) => (
                            <div key={i} className="flex justify-between text-xs items-baseline group hover:bg-slate-50 p-1 rounded transition-colors">
                                <span className="text-slate-400 font-mono w-10 shrink-0">{item.date}</span>
                                <span className="flex-1 px-2 font-medium truncate">{item.desc}</span>
                                <span className="font-bold text-emerald-700">R {item.amount.toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Credit Column */}
                <div className="flex-1 flex flex-col">
                    <div className="bg-slate-100 p-2 text-center text-[10px] font-black uppercase border-b border-slate-200 tracking-widest">Credit (Cr)</div>
                    <div className="flex-1 overflow-y-auto p-4 space-y-2">
                        {credit.map((item, i) => (
                            <div key={i} className="flex justify-between text-xs items-baseline group hover:bg-slate-50 p-1 rounded transition-colors">
                                <span className="text-slate-400 font-mono w-10 shrink-0">{item.date}</span>
                                <span className="flex-1 px-2 font-medium truncate">{item.desc}</span>
                                <span className="font-bold text-red-700">R {item.amount.toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Balancing Footer */}
            <div className="p-4 bg-slate-900 text-white flex justify-between items-center shadow-inner">
                <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest block">Closing Balance</span>
                    <span className={`text-lg font-black ${balance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                        R {Math.abs(balance).toLocaleString()} {balance >= 0 ? '(Dr)' : '(Cr)'}
                    </span>
                </div>
                <div className="px-4 py-1.5 bg-white/10 rounded-lg text-[9px] font-bold uppercase tracking-widest border border-white/5">
                    GAAP Compliant
                </div>
            </div>
        </motion.div>
    );
};
