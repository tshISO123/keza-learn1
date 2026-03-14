
import React from 'react';
import { Icons } from '../common/Icons';
import { motion } from 'framer-motion';

interface AccountingToolbarProps {
    onInsert: (text: string) => void;
}

const ACC_SHORTCUTS = [
    { label: 'Rand (R)', value: 'R', icon: <Icons.Currency /> },
    { label: 'Dr.', value: 'Debit (Dr)', icon: null },
    { label: 'Cr.', value: 'Credit (Cr)', icon: null },
    { label: 'Asset', value: 'Assets', icon: <Icons.Bank /> },
    { label: 'Equity', value: 'Owner\'s Equity', icon: <Icons.User /> },
    { label: 'Liability', value: 'Liabilities', icon: <Icons.Lock /> },
    { label: 'T-Account', value: 'Show me the T-Account for ', icon: <Icons.Table /> },
];

export const AccountingToolbar = ({ onInsert }: AccountingToolbarProps) => {
    return (
        <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0"
        >
            {ACC_SHORTCUTS.map((s, i) => (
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
