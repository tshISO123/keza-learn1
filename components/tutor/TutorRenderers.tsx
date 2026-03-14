
import React, { useState, useEffect, memo } from 'react';
import { Icons } from '../common/Icons';
import { LatexRenderer, RichTextRenderer } from '../common/Renderers';
import { TutorBlock } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

// --- Smart Text Logic ---
// Parses text and identifies terms that match known visual objects
const SmartText = ({ content, visualContext, onHighlight }: { content: string, visualContext: string[], onHighlight: (id: string) => void }) => {
    // For normal chat, we use the RichTextRenderer which now handles basic Markdown.
    // We wrap it to support click-to-highlight for specific terms.
    return (
        <RichTextRenderer content={content} enableSemantic={true} />
    );
};

export const Typewriter = ({ content, speed = 15, isStreaming = false, visualContext = [], onHighlight = () => {} }: { content: string, speed?: number, isStreaming?: boolean, visualContext?: string[], onHighlight?: (id: string) => void }) => {
    const [text, setText] = useState('');
    
    useEffect(() => {
        // Safety check to prevent crashing on undefined content
        if (!content) {
            setText("");
            return;
        }
        
        if (isStreaming) {
            setText(content);
            return;
        }
        if (content.length <= text.length) return;

        const timer = setInterval(() => {
            setText(prev => {
                const CHUNK_SIZE = 4; 
                if (prev.length >= content.length) {
                    clearInterval(timer);
                    return prev;
                }
                return content.slice(0, prev.length + CHUNK_SIZE);
            });
        }, speed);

        return () => clearInterval(timer);
    }, [content, speed, isStreaming]);

    // Use SmartText if we have visual context, otherwise standard renderer
    if (visualContext.length > 0 && !isStreaming) {
        return <SmartText content={text} visualContext={visualContext} onHighlight={onHighlight} />;
    }

    return <div className="inline"><RichTextRenderer content={text} className="inline" enableSemantic={true} /></div>;
};

const BoardSyncIndicator = ({ title }: { title?: string }) => {
    const isGeneric = !title || title.toLowerCase().includes('active') || title.toLowerCase().includes('synchronized') || title.toLowerCase() === 'lesson board';
    if (isGeneric) return null;

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-2 mt-4 bg-indigo-500/10 dark:bg-indigo-400/10 border border-indigo-200/40 dark:border-indigo-500/20 rounded-xl shadow-sm"
        >
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
            <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] whitespace-nowrap">
                Live Board Sync: {title}
            </span>
        </motion.div>
    );
};

// --- CARD COMPONENTS ---

const HintCard = ({ content }: { content: string }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-4 border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-900/10 rounded-2xl overflow-hidden shadow-sm"
        >
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-4 py-3 flex items-center justify-between text-amber-800 dark:text-amber-400 hover:bg-amber-100/50 dark:hover:bg-amber-900/20 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <Icons.Lightbulb className="text-lg" />
                    <span className="text-xs font-black uppercase tracking-widest">Hint Available</span>
                </div>
                <div className={`transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                    <Icons.CaretDown />
                </div>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="px-4 pb-4"
                    >
                        <div className="pt-2 border-t border-amber-200/50 dark:border-amber-500/20">
                            <RichTextRenderer content={content} className="text-sm text-gray-700 dark:text-gray-300 italic" />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

const MathCard = ({ content }: { content: string }) => (
    <motion.div 
        layout 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }}
        className="my-6 p-6 bg-white dark:bg-[#0B1120] border-l-4 border-indigo-500 rounded-r-2xl shadow-md overflow-x-auto relative"
    >
        <div className="absolute top-2 right-2 opacity-10"><Icons.Calculator /></div>
        <div className="flex justify-center">
            <LatexRenderer content={content} displayMode />
        </div>
    </motion.div>
);

const QuestionCard = ({ content }: { content: string }) => (
    <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="my-6 p-6 bg-gradient-to-br from-indigo-50 to-white dark:from-[#0A1120] dark:to-[#0F172A] border border-indigo-100 dark:border-indigo-500/20 rounded-[32px] shadow-xl relative overflow-hidden"
    >
        <div className="absolute top-0 right-0 p-4 opacity-5"><Icons.Sparkle className="text-4xl" /></div>
        <div className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.3em] mb-3 flex items-center gap-2">
            <div className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse"></div> Challenge
        </div>
        <div className="font-bold text-gray-900 dark:text-white text-lg leading-tight tracking-tight">
            <RichTextRenderer content={content} />
        </div>
    </motion.div>
);

const ThoughtChainRenderer = ({ steps }: { steps: string[] }) => {
    const [isOpen, setIsOpen] = useState(true);

    if (!steps || steps.length === 0) return null;

    return (
        <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="my-4 border border-indigo-100 dark:border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-900/10 rounded-2xl overflow-hidden"
        >
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-4 py-2 flex items-center justify-between text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <Icons.Brain className="text-sm" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Reasoning Plan</span>
                </div>
                <div className={`transform transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
                    <Icons.CaretDown className="text-xs" />
                </div>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                    >
                        <div className="px-4 pb-3 space-y-1.5">
                            {steps.map((step, i) => (
                                <motion.div 
                                    key={i}
                                    initial={{ opacity: 0, x: -5 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                    className="flex gap-2 items-start"
                                >
                                    <div className="w-4 h-4 rounded-full bg-indigo-100 dark:bg-indigo-500/20 flex items-center justify-center text-[8px] font-bold text-indigo-600 dark:text-indigo-300 mt-0.5 shrink-0 border border-indigo-200 dark:border-indigo-500/30">
                                        {i + 1}
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug font-medium pt-0.5">{step}</p>
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
};

const StepCard = ({ content, isStreaming }: { content: string, isStreaming: boolean }) => (
    <motion.div 
        initial={{ opacity: 0, x: -5 }} 
        animate={{ opacity: 1, x: 0 }} 
        className="flex gap-4 my-4 group items-stretch"
    >
        <div className="flex flex-col items-center">
            <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex flex-shrink-0 items-center justify-center font-black text-[10px] border border-indigo-100 dark:border-indigo-500/20 shadow-sm z-10">
                <Icons.Check />
            </div>
            {/* Connecting Line */}
            <div className="w-px bg-indigo-100 dark:bg-indigo-500/20 flex-1 my-1"></div>
        </div>
        <div className="flex-1 pb-6 text-gray-700 dark:text-gray-300 text-sm leading-relaxed font-medium bg-white dark:bg-white/5 p-4 rounded-xl border border-gray-100 dark:border-white/5 shadow-sm">
            <Typewriter content={content} isStreaming={isStreaming} />
        </div>
    </motion.div>
);

export const BlockRenderer = memo(({ block, onAction, isStreaming = false, visualContext = [], onHighlight }: { block: TutorBlock, onAction: (a: string, l: string) => void, isStreaming?: boolean, visualContext?: string[], onHighlight?: (id: string) => void }) => {
    switch (block.type) {
        case 'thought_chain':
            return <ThoughtChainRenderer steps={Array.isArray(block.content) ? block.content : []} />;

        case 'step': 
            return <StepCard content={block.content} isStreaming={isStreaming} />;
        
        case 'math': 
            return <MathCard content={block.content} />;
        
        case 'question': 
            return <QuestionCard content={block.content} />;
        
        case 'hint':
            return <HintCard content={block.content} />;

        case 'whiteboard': 
            return <BoardSyncIndicator title={(block as any).title} />;
        
        case 'visual': 
            const data = typeof block.content === 'string' ? JSON.parse(block.content) : block.content;
            return <BoardSyncIndicator title={data?.title} />;
        
        case 'buttons': 
            let btns: any[] = []; 
            try { 
                const parsed = typeof block.content === 'string' ? JSON.parse(block.content) : block.content; 
                if (Array.isArray(parsed)) btns = parsed;
            } catch(e){}
            return (
                <div className="flex flex-wrap gap-3 my-6">
                    {btns.map((b:any, i:number)=>(
                        <motion.button 
                            whileHover={{ scale: 1.05, y: -2 }} 
                            whileTap={{ scale: 0.95 }} 
                            key={i} 
                            onClick={()=>onAction(b.action, b.label)} 
                            className={`px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition-all border shadow-lg
                                ${b.style==='primary' || b.action==='next' || b.action==='correct_a'
                                    ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700' 
                                    : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-indigo-500'
                                }`
                            }
                        >
                            {b.label}
                        </motion.button>
                    ))}
                </div>
            );
        default: 
            return (
                <div className="mb-3 leading-relaxed text-gray-700 dark:text-gray-200 text-base font-medium">
                    <Typewriter content={block.content} isStreaming={isStreaming} visualContext={visualContext} onHighlight={onHighlight} />
                </div>
            );
    }
});
