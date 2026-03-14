
import React from 'react';
import { Icons } from './Icons';

export const safeLazy = (importFn: () => Promise<any>, fallbackTitle = "Module") => {
    return React.lazy(async () => {
        try {
            return await importFn();
        } catch (error) {
            console.error(`[Lazy] Failed to load ${fallbackTitle}:`, error);
            return {
                default: () => (
                    <div className="h-full w-full flex flex-col items-center justify-center p-12 text-gray-400">
                        <Icons.WifiSlash className="text-4xl mb-4 opacity-50" />
                        <h3 className="font-bold text-lg">Unable to load {fallbackTitle}</h3>
                        <p className="text-sm mb-4">Please check your connection.</p>
                        <button onClick={() => window.location.reload()} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold">Reload</button>
                    </div>
                )
            };
        }
    });
};

export const Loading = () => (
    <div className="h-screen w-screen flex items-center justify-center bg-[#020617]">
        <div className="flex flex-col items-center gap-6">
            <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-white/20 font-black uppercase tracking-[0.6em] text-[10px] animate-pulse">Synchronizing Visual Environment</p>
        </div>
    </div>
);
