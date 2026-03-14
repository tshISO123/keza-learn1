
import React from 'react';
import { motion } from 'framer-motion';

interface MathToolbarProps {
    onInsert: (latex: string) => void;
    isVisible: boolean;
}

const MATH_TOKENS = [
    { label: 'x²', value: '^2', icon: null },
    { label: '√x', value: '\\sqrt{}', icon: null },
    { label: 'a/b', value: '\\frac{}{}', icon: null },
    { label: 'π', value: '\\pi', icon: null },
    { label: 'θ', value: '\\theta', icon: null },
    { label: 'Σ', value: '\\sum', icon: null },
    { label: 'Δ', value: '\\Delta', icon: null },
    { label: '±', value: '\\pm', icon: null },
    { label: '≠', value: '\\neq', icon: null },
    { label: '≈', value: '\\approx', icon: null },
    { label: '∞', value: '\\infty', icon: null },
    { label: 'log', value: '\\log_{}()', icon: null },
    { label: 'sin', value: '\\sin()', icon: null },
    { label: 'cos', value: '\\cos()', icon: null },
    { label: 'tan', value: '\\tan()', icon: null },
];

export const MathToolbar = ({ onInsert, isVisible }: MathToolbarProps) => {
    if (!isVisible) return null;

    return (
        <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 shrink-0"
        >
            {MATH_TOKENS.map((token, i) => (
                <button
                    key={i}
                    onClick={() => onInsert(token.value)}
                    className="flex-shrink-0 px-3 py-1.5 bg-gray-100 dark:bg-[#1E1F20] border border-gray-200 dark:border-[#333] rounded-lg text-[11px] font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[#2A2B2D] transition-colors active:scale-95"
                >
                    {token.label}
                </button>
            ))}
        </motion.div>
    );
};
