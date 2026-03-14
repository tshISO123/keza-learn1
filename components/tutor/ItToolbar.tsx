
import React from 'react';
import { Icons } from '../common/Icons';
import { motion } from 'framer-motion';

interface ItToolbarProps {
    onInsert: (code: string) => void;
}

const IT_SNIPPETS = [
    { label: 'Print', value: 'System.out.println("");', icon: <Icons.Terminal /> },
    { label: 'For Loop', value: 'for (int i = 0; i < n; i++) {\n  \n}', icon: <Icons.Code /> },
    { label: 'If', value: 'if (condition) {\n  \n}', icon: <Icons.Code /> },
    { label: 'Array', value: 'int[] arr = new int[10];', icon: <Icons.Database /> },
    { label: 'Trace Table', value: 'I need a trace table for this loop:', icon: <Icons.Table /> },
    { label: 'Pseudocode', value: 'BEGIN\n  \nEND', icon: <Icons.FileText /> },
];

export const ItToolbar = ({ onInsert }: ItToolbarProps) => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0"
        >
            {IT_SNIPPETS.map((snippet, i) => (
                <button
                    key={i}
                    onClick={() => onInsert(snippet.value)}
                    className="flex-shrink-0 px-3 py-1.5 bg-gray-100 dark:bg-[#1E1F20] border border-gray-200 dark:border-[#333] rounded-lg text-[11px] font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#2A2B2D] transition-colors active:scale-95 flex items-center gap-2"
                >
                    {snippet.icon} {snippet.label}
                </button>
            ))}
        </motion.div>
    );
};
