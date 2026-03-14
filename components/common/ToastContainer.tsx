
import React from 'react';
import { useToastStore, ToastType } from '../../services/toast';
import { Icons } from './Icons';
import { motion, AnimatePresence } from 'framer-motion';

const ToastIcon = ({ type }: { type: ToastType }) => {
    switch (type) {
        case 'success': return <div className="text-green-500"><Icons.CheckCircle /></div>;
        case 'error': return <div className="text-red-500"><Icons.Warning /></div>;
        case 'warning': return <div className="text-yellow-500"><Icons.Warning /></div>;
        default: return <div className="text-blue-500"><Icons.CheckCircle /></div>;
    }
};

export const ToastContainer = () => {
    const { toasts, removeToast } = useToastStore();

    return (
        <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
            <AnimatePresence mode='popLayout'>
                {toasts.map((t) => (
                    <motion.div
                        key={t.id}
                        initial={{ opacity: 0, x: 20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 20, scale: 0.95 }}
                        layout
                        className="pointer-events-auto min-w-[300px] max-w-sm bg-white dark:bg-[#1E293B] border border-gray-100 dark:border-white/10 shadow-xl rounded-xl p-4 flex items-start gap-3 backdrop-blur-md"
                    >
                        <div className="mt-0.5"><ToastIcon type={t.type} /></div>
                        <div className="flex-1">
                            <h4 className="text-sm font-bold text-gray-900 dark:text-white">{t.title}</h4>
                            {t.message && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{t.message}</p>}
                        </div>
                        <button onClick={() => removeToast(t.id)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                            <Icons.X />
                        </button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
};
