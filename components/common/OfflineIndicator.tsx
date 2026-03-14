
import React from 'react';
import { useStore } from '../../services/store';
import { useSyncStore } from '../../services/sync';
import { Icons } from './Icons';
import { motion, AnimatePresence } from 'framer-motion';

export const OfflineIndicator = () => {
    const { isOffline } = useStore();
    const { isSyncing, queue } = useSyncStore();
    if (!isOffline && queue.length === 0 && !isSyncing) return null;

    return (
        <div className="fixed bottom-6 left-6 z-[100] flex flex-col gap-2 font-sans">
            <AnimatePresence mode="wait">
                {/* STATE 1: OFFLINE MODE */}
                {isOffline && (
                    <motion.div 
                        key="offline"
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        className="bg-slate-900/90 backdrop-blur-md text-white px-5 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-white/10 min-w-[280px]"
                    >
                        <div className="relative">
                            <div className="p-2.5 bg-amber-500/20 rounded-full text-amber-400">
                                <Icons.WifiSlash className="text-xl" />
                            </div>
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-500 border-2 border-slate-900 rounded-full animate-pulse"></div>
                        </div>
                        <div>
                            <p className="text-sm font-black uppercase tracking-wide text-amber-400">Offline Mode</p>
                            <p className="text-xs text-slate-300 font-medium mt-0.5">
                                {queue.length === 0 
                                    ? "Changes will save to device." 
                                    : `${queue.length} change${queue.length === 1 ? '' : 's'} queued for upload.`}
                            </p>
                        </div>
                    </motion.div>
                )}

                {/* STATE 2: SYNCING */}
                {!isOffline && (isSyncing || queue.length > 0) && (
                    <motion.div 
                        key="syncing"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="bg-white/90 backdrop-blur-md text-slate-800 px-5 py-4 rounded-2xl shadow-xl flex items-center gap-4 border border-indigo-100 min-w-[280px]"
                    >
                        <div className="relative">
                            <div className="p-2.5 bg-indigo-50 rounded-full text-indigo-600">
                                <Icons.FloppyDisk className="text-xl" />
                            </div>
                            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 36 36">
                                <path className="text-indigo-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4" />
                                <path className="text-indigo-600 animate-[spin_1s_linear_infinite]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831" fill="none" stroke="currentColor" strokeWidth="4" strokeDasharray="100, 100" strokeDashoffset="75" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm font-black uppercase tracking-wide text-indigo-600">Syncing Cloud</p>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                                Uploading {queue.length} pending item{queue.length !== 1 ? 's' : ''}...
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
