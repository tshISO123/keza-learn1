
import React from 'react';
import { Icons } from '../common/Icons';
import { motion } from 'framer-motion';

interface ScienceToolbarProps {
    onInsert: (text: string) => void;
}

const SCI_SHORTCUTS = [
    { label: 'Newton (N)', value: 'N', icon: null },
    { label: 'kg', value: 'kg', icon: null },
    { label: 'm/s²', value: 'm/s^2', icon: null },
    { label: 'Coulomb (C)', value: 'C', icon: null },
    { label: 'Ohm (Ω)', value: '\\Omega', icon: null },
    { label: 'Mole', value: 'mol', icon: null },
    { label: 'Reacts →', value: ' \rightarrow ', icon: null },
    { label: 'FBD', value: 'Draw a Free Body Diagram for ', icon: <Icons.Triangle /> },
];

export const ScienceToolbar = ({ onInsert }: ScienceToolbarProps) => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0"
        >
            {SCI_SHORTCUTS.map((s, i) => (
                <button
                    key={i}
                    onClick={() => onInsert(s.value)}
                    className="flex-shrink-0 px-3 py-1.5 bg-gray-100 dark:bg-[#1E1F20] border border-gray-200 dark:border-[#333] rounded-lg text-[11px] font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#2A2B2D] transition-colors active:scale-95 flex items-center gap-2"
                >
                    {s.icon} {s.label}
                </button>
            ))}
        </motion.div>
    );
};
