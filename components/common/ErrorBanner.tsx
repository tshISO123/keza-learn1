
import React from 'react';
import { Icons } from './Icons';
import { motion, AnimatePresence } from 'framer-motion';

interface ErrorBannerProps {
    message: string;
    onRetry?: () => void;
    onDismiss?: () => void;
    variant?: 'danger' | 'warning';
}

export const ErrorBanner = ({ message, onRetry, onDismiss, variant = 'danger' }: ErrorBannerProps) => {
    return (
        <AnimatePresence>
            {message && (
                <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className={`overflow-hidden w-full ${variant === 'danger' ? 'bg-red-500' : 'bg-amber-500'} text-white shadow-lg`}
                >
                    <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="flex-shrink-0">
                                {variant === 'danger' ? <Icons.Warning className="text-white" /> : <Icons.Warning className="text-white" />}
                            </div>
                            <p className="text-sm font-bold truncate">
                                {message}
                            </p>
                        </div>
                        <div className="flex items-center gap-4 shrink-0">
                            {onRetry && (
                                <button
                                    onClick={onRetry}
                                    className="bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-colors"
                                >
                                    Retry
                                </button>
                            )}
                            {onDismiss && (
                                <button onClick={onDismiss} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                                    <Icons.X />
                                </button>
                            )}
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
