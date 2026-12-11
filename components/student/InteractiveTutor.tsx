import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Icons } from '../common/Icons';
import { useTutorEngine } from '../../hooks/useTutorEngine';
import { BlockRenderer } from '../tutor/TutorRenderers';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, useContentStore, useStudentStore } from '../../services/store';
import { MathToolbar } from '../tutor/MathToolbar';
import { api } from '../../services/api';
import { getEnabledSubjectToolIds } from '../../registry';

type TopicObjective = { id: string; description: string; bloomLevel?: string };
type TopicCatalogItem = { id: string; title: string; objectives: TopicObjective[] };

// --- Sub-Component: Teacher Asset Library Picker ---
const AssetPicker = ({ onSelect, onClose, subject }: { onSelect: (url: string) => void, onClose: () => void, subject?: string }) => {
    const { courses } = useContentStore();
    
    // Extract images uploaded by teachers in the relevant courses
    const teacherAssets = useMemo(() => {
        const assets: { url: string, title: string, source: string }[] = [];
        courses.forEach(c => {
            // Filter by subject if provided, otherwise show all
            if (subject && !c.subject.toLowerCase().includes(subject.toLowerCase())) return;
            
            // Safe access to modules
            if (c.modules && Array.isArray(c.modules)) {
                c.modules.forEach(m => {
                    // Safe access to items
                    if (m.items && Array.isArray(m.items)) {
                        m.items.forEach(item => {
                            const itemTitle = (item.title || '').toLowerCase();
                            if (item.type === 'file' && (itemTitle.includes('png') || itemTitle.includes('jpg') || itemTitle.includes('diagram'))) {
                                assets.push({ url: item.content || '', title: item.title, source: m.title });
                            }
                            if (item.type === 'ai_lesson') {
                                try {
                                    const parsed = JSON.parse(item.content || '{}');
                                    if (parsed.slides && Array.isArray(parsed.slides)) {
                                        parsed.slides.forEach((slide: any) => {
                                            if (slide.visualType === 'image' && slide.visualData) {
                                                assets.push({ url: slide.visualData, title: slide.title, source: item.title });
                                            }
                                        });
                                    }
                                } catch(e) {}
                            }
                        });
                    }
                });
            }
        });
        return assets;
    }, [courses, subject]);

    return (
        <div className="absolute bottom-16 left-4 right-4 bg-white dark:bg-[#1E293B] rounded-2xl shadow-xl border border-gray-200 dark:border-white/10 p-4 max-h-60 overflow-y-auto z-50 animate-in slide-in-from-bottom-2">
            <div className="flex justify-between items-center mb-3">
                <h4 className="text-xs font-bold text-gray-500 uppercase">Library Assets</h4>
                <button onClick={onClose}><Icons.X className="text-gray-400" /></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
                {teacherAssets.map((asset, i) => (
                    <button key={i} onClick={() => onSelect(asset.url)} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 dark:border-white/10 group">
                        <img src={asset.url} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-[9px] text-white font-bold truncate px-1">{asset.title}</span>
                        </div>
                    </button>
                ))}
                {teacherAssets.length === 0 && <p className="text-xs text-gray-400 col-span-3 text-center py-4">No assets found for {subject}</p>}
            </div>
        </div>
    );
};


/** Renders "x^2" and "x^{n+1}" in typed input as superscripts for a live preview. */
const renderExponentPreview = (text: string): React.ReactNode[] =>
    text.split(/(\^\{[^}]*\}|\^[A-Za-z0-9.]+)/g).filter(Boolean).map((part, i) =>
        part.startsWith('^')
            ? <sup key={i}>{part.startsWith('^{') ? part.slice(2, -1) : part.slice(1)}</sup>
            : <React.Fragment key={i}>{part}</React.Fragment>
    );

export const InteractiveTutor = ({ onBack, context }: { onBack?: () => void, context: { subject: string, topic: string, grade: string, classTopics?: string[], topicId?: string, learningObjectives?: any[], courseId?: string, topicCatalog?: TopicCatalogItem[] } }) => {
    const catalog = useMemo(() => {
        if (Array.isArray(context.topicCatalog) && context.topicCatalog.length > 0) {
            return context.topicCatalog;
        }
        return [{
            id: context.topicId || context.topic,
            title: context.topic,
            objectives: (context.learningObjectives || []).map((o: any) => ({
                id: o.id,
                description: o.description,
                bloomLevel: o.bloomLevel,
            })),
        }];
    }, [context.topicCatalog, context.topic, context.topicId, context.learningObjectives]);

    const [selectedTopicId, setSelectedTopicId] = useState<string>(context.topicId || catalog[0]?.id || '');
    const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(null);

    const selectedTopic = useMemo(
        () => catalog.find((t) => t.id === selectedTopicId) || catalog[0],
        [catalog, selectedTopicId]
    );

    const selectedObjective = useMemo(
        () => selectedTopic?.objectives?.find((obj) => obj.id === selectedObjectiveId) || null,
        [selectedTopic, selectedObjectiveId]
    );

    const sessionContext = useMemo(() => ({
        ...context,
        topic: selectedTopic?.title || context.topic,
        topicId: selectedTopic?.id || context.topicId,
        classTopics: catalog.map((t) => t.title),
        learningObjectives: selectedObjective ? [selectedObjective] : [],
    }), [context, selectedTopic, selectedObjective, catalog]);

    const { messages, status, handleSendMessage, resetChat, updateActiveSession, canvasState, sessionId } = useTutorEngine(sessionContext);
    const [input, setInput] = useState('');
    const [showMath, setShowMath] = useState(false);
    const [showAssets, setShowAssets] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const normalizedSubjectId = useMemo(
        () => (context.subject || '').toLowerCase().trim().replace(/\s+/g, '-'),
        [context.subject]
    );

    const enabledToolIds = useMemo(() => {
        if (!context.courseId || !normalizedSubjectId) return [] as string[];
        return getEnabledSubjectToolIds(normalizedSubjectId, context.courseId);
    }, [context.courseId, normalizedSubjectId]);

    const canUseCanvasTools = enabledToolIds.includes('updateCanvas');
    const objectiveLocked = Boolean(selectedObjective);

    const renderMathPreview = (text: string) => {
        const functionNames = ['sqrt', 'sin', 'cos', 'tan', 'log', 'ln', 'exp', 'abs', 'pow'];

        const extractParen = (input: string, start: number) => {
            if (input[start] !== '(') return null;
            let depth = 0;
            for (let j = start; j < input.length; j += 1) {
                if (input[j] === '(') depth += 1;
                if (input[j] === ')') depth -= 1;
                if (depth === 0) {
                    return { content: input.slice(start + 1, j), end: j + 1 };
                }
            }
            return null;
        };

        const parseSegment = (segment: string, keyPrefix = 'seg') => {
            const nodes: React.ReactNode[] = [];
            let i = 0;

            while (i < segment.length) {
                const ch = segment[i];

                const fn = functionNames.find(name => segment.startsWith(name, i) && segment[i + name.length] === '(');
                if (fn) {
                    const paren = extractParen(segment, i + fn.length);
                    if (paren) {
                        const inner = parseSegment(paren.content, `${keyPrefix}-${i}`);
                        if (fn === 'sqrt') {
                            nodes.push(
                                <span key={`${keyPrefix}-sqrt-${i}`} className="font-semibold">
                                    √(<span className="text-slate-700 dark:text-slate-200">{inner}</span>)
                                </span>
                            );
                        } else {
                            nodes.push(
                                <span key={`${keyPrefix}-fn-${i}`} className="font-semibold text-slate-700 dark:text-slate-200">
                                    {fn}({inner})
                                </span>
                            );
                        }
                        i = paren.end;
                        continue;
                    }
                }

                if (ch === '^') {
                    const next = segment[i + 1];
                    if (!next) {
                        nodes.push('^');
                        i += 1;
                        continue;
                    }

                    if (next === '{') {
                        let j = i + 2;
                        let exponent = '';
                        while (j < segment.length && segment[j] !== '}') {
                            exponent += segment[j];
                            j += 1;
                        }
                        if (j < segment.length && segment[j] === '}') {
                            nodes.push(<sup key={`${keyPrefix}-exp-${i}`} className="text-[10px] font-semibold">{exponent || ' '}</sup>);
                            i = j + 1;
                            continue;
                        }
                    }

                    nodes.push(<sup key={`${keyPrefix}-exp-${i}`} className="text-[10px] font-semibold">{next}</sup>);
                    i += 2;
                    continue;
                }

                nodes.push(ch);
                i += 1;
            }

            return nodes;
        };

        return parseSegment(text);
    };

    useEffect(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }, [messages, status]);

    useEffect(() => {
        if (!sessionId || !selectedObjective) return;
        if (messages.length > 0) return;

        const introMsg = {
            id: `ai-objective-intro-${Date.now()}`,
            sender: 'ai',
            role: 'model',
            text: `Objective selected: ${selectedObjective.description}`,
            blocks: [
                {
                    type: 'explanation',
                    content: `Great choice. We will focus only on this objective:\n\n• ${selectedObjective.description}`
                }
            ],
            timestamp: Date.now()
        } as any;

        updateActiveSession([introMsg], canvasState as any);
    }, [sessionId, selectedObjective, messages.length, updateActiveSession, canvasState]);

    const chooseObjective = (topicId: string, objectiveId: string) => {
        setSelectedTopicId(topicId);
        setSelectedObjectiveId(objectiveId);
        resetChat();
        updateActiveSession([], canvasState as any);
        setInput('');
    };

    const handleSubmit = () => {
        if (!selectedObjective) return;
        if (!input.trim()) return;
        handleSendMessage(input);
        setInput('');
        setShowMath(false);
        setShowAssets(false);
    };

    const handleInsertMath = (latex: string) => {
        setInput(prev => prev + latex);
    };

    // NEW: Handle session exit with post-session assessment
    const handleBack = async () => {
        if (sessionId) {
            try {
                const objective = context.learningObjectives?.[0];
                await api.tutor.endSession(sessionId, objective?.id);
            } catch (error) {
                console.warn('[InteractiveTutor] Session end failed (non-critical):', error);
                // Continue to navigate back even if assessment fails
            }
        }
        onBack?.();
    };

    const handleResetSession = () => {
        resetChat();
        updateActiveSession([], canvasState as any);
        setSelectedObjectiveId(null);
        setInput('');
    };

    return (
        <div className="flex flex-col h-screen min-h-screen relative bg-gradient-to-b from-slate-50 via-white to-slate-100 dark:from-[#05070F] dark:via-[#05070F] dark:to-[#0A1122]">
            {/* Header */}
            <div className="h-16 sm:h-18 flex items-center justify-between px-4 sm:px-6 border-b border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0A1122]/80 backdrop-blur-xl shrink-0">
                <div className="flex items-center gap-3 sm:gap-4">
                    {onBack && (
                        <button onClick={handleBack} className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full text-slate-500">
                            <Icons.ArrowLeft />
                        </button>
                    )}
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-slate-900 flex items-center justify-center text-white text-sm font-black">
                        T
                    </div>
                    <div>
                        <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-wide">Thandi AI Tutor</h2>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-widest">
                            {(selectedTopic?.title || context.topic)} • {context.subject}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="hidden sm:inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-emerald-100 text-emerald-700">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Live
                    </span>
                    <button onClick={handleResetSession} className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-rose-500 transition-colors">
                        Reset
                    </button>
                </div>
            </div>

            {!objectiveLocked && (
                <div className="px-4 sm:px-8 py-4 border-b border-slate-200/70 dark:border-white/10 bg-white/60 dark:bg-[#0A1122]/50">
                    <div className="max-w-5xl mx-auto rounded-2xl border border-indigo-200/70 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-900/10 p-4 sm:p-5">
                        <p className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-300 mb-3">Choose what to study</p>
                        <div className="space-y-3">
                            {catalog.map((topic) => (
                                <div key={topic.id} className="rounded-xl border border-indigo-100 dark:border-indigo-500/20 bg-white dark:bg-white/5 p-3">
                                    <div className="flex items-center justify-between mb-2">
                                        <p className="text-sm font-black text-slate-900 dark:text-white">{topic.title}</p>
                                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{topic.objectives?.length || 0} objectives</span>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {(topic.objectives || []).map((objective) => (
                                            <button
                                                key={objective.id}
                                                onClick={() => chooseObjective(topic.id, objective.id)}
                                                className="px-3 py-2 rounded-lg text-xs font-bold bg-indigo-100 text-indigo-700 hover:bg-indigo-200 transition-colors"
                                            >
                                                {objective.description}
                                            </button>
                                        ))}
                                        {(!topic.objectives || topic.objectives.length === 0) && (
                                            <span className="text-xs text-slate-500">No objectives configured for this topic.</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Chat Area */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8 space-y-6" ref={scrollRef}>
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center text-slate-400">
                        <div className="w-16 h-16 rounded-3xl bg-white/80 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 flex items-center justify-center shadow-sm">
                            <Icons.Sparkle className="text-3xl" />
                        </div>
                        <p className="text-sm font-bold mt-4">
                            {objectiveLocked
                                ? `Objective focus: ${selectedObjective?.description}`
                                : 'Select a topic objective to begin this tutor session.'}
                        </p>
                        <p className="text-xs mt-1">
                            {objectiveLocked
                                ? `Topic: ${selectedTopic?.title}`
                                : 'The tutor teaches only teacher-defined objectives.'}
                        </p>
                    </div>
                )}
                {messages.map((msg, i) => (
                    <motion.div 
                        key={msg.id || i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                        <div className={`max-w-[92%] sm:max-w-[78%] rounded-3xl px-4 py-3 sm:px-5 sm:py-4 text-sm leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-gradient-to-br from-slate-900 to-indigo-700 text-white rounded-br-lg' : 'bg-white/90 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-slate-800 dark:text-slate-100 rounded-bl-lg backdrop-blur'}`}>
                            {msg.image && (
                                <img src={msg.image} className="max-w-full rounded-2xl mb-3 border border-white/20" alt="User upload" />
                            )}
                            {msg.blocks.map((b, idx) => (
                                <BlockRenderer key={idx} block={b} onAction={(a, l) => selectedObjective && handleSendMessage(l)} />
                            ))}
                        </div>
                    </motion.div>
                ))}
                {status === 'thinking' && (
                    <div className="flex items-center gap-2 text-slate-400 text-xs ml-4">
                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-75"></div>
                        <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce delay-150"></div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="p-4 sm:p-6 bg-white/90 dark:bg-[#0A1122]/90 border-t border-slate-200/80 dark:border-white/10 backdrop-blur-xl shrink-0">
                <AnimatePresence>
                    {showAssets && objectiveLocked && <AssetPicker subject={context.subject} onSelect={(url) => { handleSendMessage("Analyze this image", url); setShowAssets(false); }} onClose={() => setShowAssets(false)} />}
                </AnimatePresence>
                
                <MathToolbar isVisible={showMath && canUseCanvasTools && objectiveLocked} onInsert={handleInsertMath} />

                {input.includes('^') && (
                    <div className="mb-3 px-4 py-2 rounded-xl bg-amber-50/70 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-500/20 text-slate-800 dark:text-slate-100 text-sm font-medium">
                        {renderExponentPreview(input)}
                    </div>
                )}
                
                <div className="flex items-center gap-2 mt-2">
                    {canUseCanvasTools && objectiveLocked && (
                        <button onClick={() => setShowAssets(!showAssets)} className={`p-3 rounded-2xl transition-colors ${showAssets ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 dark:bg-white/5 text-slate-500'}`}>
                            <Icons.FileImage />
                        </button>
                    )}
                    {canUseCanvasTools && objectiveLocked && (
                        <button onClick={() => setShowMath(!showMath)} className={`p-3 rounded-2xl transition-colors ${showMath ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 dark:bg-white/5 text-slate-500'}`}>
                            <Icons.Calculator />
                        </button>
                    )}
                    <div className="flex-1 bg-slate-100 dark:bg-white/5 rounded-2xl flex items-center px-4 shadow-inner relative">
                        <div className="absolute inset-0 flex items-center px-4 py-3 text-sm text-slate-900 dark:text-white pointer-events-none">
                            {input.length > 0 ? renderMathPreview(input) : (
                                <span className="text-slate-400">Ask Thandi anything...</span>
                            )}
                        </div>
                        <input 
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                            placeholder={objectiveLocked ? 'Ask about this objective...' : 'Select an objective first...'}
                            className="w-full bg-transparent border-none outline-none py-3 text-sm text-transparent caret-slate-900 dark:caret-white placeholder-transparent"
                            disabled={status === 'thinking' || !objectiveLocked}
                        />
                    </div>
                    <button 
                        onClick={handleSubmit} 
                        disabled={!input.trim() || status === 'thinking' || !objectiveLocked}
                        className="p-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 disabled:opacity-50 transition-colors shadow-lg"
                    >
                        <Icons.PaperPlaneRight />
                    </button>
                </div>
            </div>
        </div>
    );
};