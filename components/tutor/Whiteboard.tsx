
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Icons } from '../common/Icons';
import { LatexRenderer } from '../common/Renderers';

interface WhiteboardStep {
    content: string;
    label?: string;
    isKeyResult?: boolean;
}

interface WhiteboardProps {
    title?: string;
    steps: (string | WhiteboardStep)[];
    activeStepIndex?: number;
    theme?: 'slate' | 'paper';
    subjectColor?: string;
}

export const Whiteboard: React.FC<WhiteboardProps> = ({ 
    title, 
    steps = [], 
    activeStepIndex = -1,
    theme = 'slate',
    subjectColor = 'indigo'
}) => {
    const isSlate = theme === 'slate';
    
    return (
        <div className="h-full flex flex-col overflow-hidden">
            {/* Header Area */}
            <div className="mb-8 shrink-0">
                <motion.div 
                    initial={{ opacity: 0, x: -20 }} 
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-baseline gap-4"
                >
                    <h3 className={`text-3xl md:text-4xl font-display font-black tracking-tight ${isSlate ? 'text-white' : 'text-slate-900'}`}>
                        {title || "Instructional Logic"}
                    </h3>
                    <span className={`text-xs font-black uppercase tracking-[0.3em] opacity-40 ${isSlate ? 'text-white' : 'text-slate-400'}`}>
                        Board v2.0
                    </span>
                </motion.div>
                <div className={`h-1 w-24 rounded-full mt-4 bg-${subjectColor}-500 shadow-glow`}></div>
            </div>

            {/* Steps Container */}
            <div className="flex-1 overflow-y-auto custom-scrollbar pr-4 pb-20 space-y-6">
                <AnimatePresence mode="popLayout">
                    {steps.length === 0 ? (
                        <motion.div 
                            initial={{ opacity: 0 }} 
                            animate={{ opacity: 1 }} 
                            className="h-full flex flex-col items-center justify-center text-center opacity-20"
                        >
                            <Icons.Pencil className={`text-6xl mb-4 ${isSlate ? 'text-white' : 'text-slate-400'}`} />
                            <p className={`text-sm font-black uppercase tracking-widest ${isSlate ? 'text-white' : 'text-slate-400'}`}>
                                Awaiting Pedagogical Input...
                            </p>
                        </motion.div>
                    ) : (
                        steps.map((rawStep, i) => {
                            const step: WhiteboardStep = typeof rawStep === 'string' ? { content: rawStep } : rawStep;
                            const isActive = i === activeStepIndex || activeStepIndex === -1;
                            const isPast = i < activeStepIndex;

                            return (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                                    animate={{ 
                                        opacity: isActive ? 1 : 0.4, 
                                        scale: isActive ? 1 : 0.98,
                                        y: 0 
                                    }}
                                    className={`
                                        relative p-8 md:p-10 rounded-[32px] border-2 transition-all duration-500
                                        ${isSlate 
                                            ? 'bg-white/[0.03] border-white/[0.05] hover:bg-white/[0.06]' 
                                            : 'bg-white border-slate-100 shadow-soft hover:shadow-xl'
                                        }
                                        ${isActive && !isSlate ? 'ring-4 ring-indigo-500/5 border-indigo-100' : ''}
                                        ${step.isKeyResult ? 'border-dashed border-indigo-400/40' : ''}
                                    `}
                                >
                                    <div className="flex items-start gap-8">
                                        {/* Step Marker */}
                                        <div className="shrink-0 flex flex-col items-center gap-2">
                                            <div className={`
                                                w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shadow-lg
                                                ${isSlate ? 'bg-gray-800 text-white' : 'bg-slate-100 text-slate-500'}
                                                ${isActive ? `bg-${subjectColor}-600 text-white scale-110` : ''}
                                            `}>
                                                {i + 1}
                                            </div>
                                            {isPast && <div className="text-green-500 text-xs"><Icons.CheckCircle /></div>}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            {step.label && (
                                                <span className={`text-[10px] font-black uppercase tracking-widest block mb-3 opacity-50 ${isSlate ? 'text-white' : 'text-slate-400'}`}>
                                                    {step.label}
                                                </span>
                                            )}
                                            <div className={`
                                                prose prose-lg transition-all duration-500
                                                ${isSlate ? 'text-white' : 'text-slate-800'}
                                                ${isActive ? 'scale-105 origin-left' : ''}
                                            `}>
                                                <LatexRenderer content={step.content} displayMode />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Probe (Hidden in Slate mode for cleaner look) */}
                                    {!isSlate && (
                                        <button className="absolute top-4 right-6 opacity-0 group-hover:opacity-100 transition-opacity p-2 text-slate-300 hover:text-indigo-500">
                                            <Icons.Question />
                                        </button>
                                    )}
                                </motion.div>
                            );
                        })
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
