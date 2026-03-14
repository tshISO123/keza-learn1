
import React from 'react';

export const KezaLogo = ({ className = "w-8 h-8", color = "currentColor" }: { className?: string, color?: string }) => (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
        {/* Abstract "K" formed by geometric growth shapes */}
        <path 
            d="M20 15C20 9.47715 24.4772 5 30 5H36C41.5228 5 46 9.47715 46 15V85C46 90.5228 41.5228 95 36 95H30C24.4772 95 20 90.5228 20 85V15Z" 
            fill={color} 
        />
        <path 
            d="M90 15C90 9.47715 85.5228 5 80 5H74C68.4772 5 64 9.47715 64 15V42L46 56V34L76 8.5" 
            fill={color} 
            fillOpacity="0.6"
        />
        <path 
            d="M46 56L68 85H80C85.5228 85 90 80.5228 90 75V68L46 34V56Z" 
            fill={color} 
            fillOpacity="0.8"
        />
    </svg>
);

export const BrandMark = () => (
    <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <KezaLogo className="w-6 h-6 text-white" />
        </div>
        <div className="flex flex-col">
            <h1 className="font-display font-black text-slate-900 dark:text-white tracking-tight text-xl leading-none">
                Keza<span className="text-indigo-500">Learn</span>
            </h1>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em]">Education OS</span>
        </div>
    </div>
);
