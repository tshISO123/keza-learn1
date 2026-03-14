
import React from 'react';
import { motion } from 'framer-motion';
import DOMPurify from 'dompurify';

interface GraphRendererProps {
    svgData: string;
    title?: string;
}

export const GraphRenderer = ({ svgData, title }: GraphRendererProps) => {
    if (!svgData) return null;

    // Security: Sanitize SVG while allowing standard SVG profiles
    const cleanSvg = DOMPurify.sanitize(svgData, {
        USE_PROFILES: { svg: true, svgFilters: true },
        ADD_ATTR: ['xmlns', 'viewBox', 'd', 'fill', 'stroke']
    });

    // Ensure no script tags / JS links remain; extra sanitize pass
    const safeSvg = DOMPurify.sanitize(cleanSvg, { USE_PROFILES: { svg: true } });

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="h-full w-full flex flex-col bg-white dark:bg-keza-dark-surface rounded-[32px] overflow-hidden shadow-2xl relative"
        >
            <div className="absolute top-6 left-8 z-10">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.3em] mb-1 block">Python Code Pipeline</span>
                <h3 className="text-xl font-display font-black text-slate-900 dark:text-white uppercase tracking-tight">{title || "Calculated Visualization"}</h3>
            </div>

            <div className="flex-1 flex items-center justify-center p-6 md:p-12 overflow-hidden">
                <div 
                    className="w-full h-full max-w-full max-h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:drop-shadow-xl"
                    dangerouslySetInnerHTML={{ __html: safeSvg }} 
                />
            </div>

            <div className="absolute bottom-6 right-8 opacity-20 pointer-events-none">
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">100% Calculated Logic</span>
            </div>
        </motion.div>
    );
};
