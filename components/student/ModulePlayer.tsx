
import React, { useEffect, useState } from 'react';
import { Icons } from '../common/Icons';
import { Module, Course, ModuleItem, LabAssignmentConfig } from '../../types';
import { RichTextRenderer } from '../common/Renderers';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../../services/store';

// Specialized Logic Imports
import { YouTubePlayer } from './player/YouTubePlayer';
import { AILessonView } from './player/AILessonView';
import { AssessmentView } from './player/AssessmentView';
import { IntuitionLabView } from './IntuitionLabView';
import { GraphingTutor } from './GraphingTutor';

export const ModulePlayer = ({ module, course, onBack }: { module: Module, course: Course, onBack: () => void }) => {
    const { currentUser, logEngagement } = useStore();
    // 1. SIMPLE STATE: Trust the props.
    // If module.items exists, use it. No async hydration.
    const items = module?.items || [];
    const [selectedItem, setSelectedItem] = useState<ModuleItem | null>(items.length > 0 ? items[0] : null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    useEffect(() => {
        if (!currentUser || !selectedItem) return;
        const startedAt = Date.now();
        const topicId = module?.title || module?.id || 'General';
        const activityType = selectedItem.type;

        return () => {
            const duration = (Date.now() - startedAt) / 1000;
            logEngagement(currentUser.id, duration, activityType, topicId);
        };
    }, [currentUser, selectedItem?.id, selectedItem?.type, module?.title, module?.id, logEngagement]);

    // 2. RENDER STRATEGY: Switch based on content type
    const parseLabConfig = (item: ModuleItem): LabAssignmentConfig => {
        if (!item.content) return {};
        try {
            const parsed = JSON.parse(item.content);
            return typeof parsed === 'object' && parsed ? parsed : {};
        } catch {
            return {};
        }
    };

    const renderContent = () => {
        if (!selectedItem) return <div className="text-white text-center opacity-50 mt-20">Select a topic from the sidebar</div>;

        // Interactive Labs
        if (selectedItem.type === 'intuition_lab') {
            const labConfig = parseLabConfig(selectedItem);
            const presetTopic = labConfig.preset || selectedItem.title;
            return (
                <IntuitionLabView
                    onBack={() => setSelectedItem(null)}
                    topic={presetTopic}
                    assignment={{
                        prompt: labConfig.prompt,
                        reflectionPrompt: labConfig.reflectionPrompt,
                        objectiveId: labConfig.objectiveId
                    }}
                />
            );
        }

        if (selectedItem.type === 'graphing_lab') {
            const labConfig = parseLabConfig(selectedItem);
            return (
                <GraphingTutor
                    data={{
                        preset: labConfig.preset,
                        prompt: labConfig.prompt,
                        reflectionPrompt: labConfig.reflectionPrompt,
                        objectiveId: labConfig.objectiveId
                    }}
                    onBack={() => setSelectedItem(null)}
                />
            );
        }

        // AI Lessons / Graphing
        if (selectedItem.type === 'ai_lesson') {
            let parsedContent: any = {};
            try {
                parsedContent = selectedItem.content ? JSON.parse(selectedItem.content) : {};
            } catch(e) { 
                console.warn("JSON Parse error in lesson", e); 
            }

            if (parsedContent.subject === 'graphing-lab') {
                return <GraphingTutor data={parsedContent} onBack={() => setSelectedItem(null)} />;
            }
            
            // Pass raw string content, let view handle parsing
            return <AILessonView data={selectedItem.content || ''} onBack={onBack} />;
        }
        
        // Quizzes
        if (selectedItem.type === 'quiz' || selectedItem.type === 'past_paper') {
            return <AssessmentView item={selectedItem} course={course} topicId={module?.id || module?.title} onBack={() => setSelectedItem(null)} />;
        }

        // Video
        if (selectedItem.type === 'video') {
            return (
                <div className="w-full h-full flex items-center justify-center p-4 md:p-10">
                    <div className="w-full max-w-5xl aspect-video rounded-[32px] overflow-hidden shadow-2xl border border-white/10 bg-black">
                        <YouTubePlayer url={selectedItem.content || ''} title={selectedItem.title} />
                    </div>
                </div>
            );
        }

        // Default: Note/File (Simple Render)
        return (
            <div className="w-full max-w-4xl bg-white p-8 md:p-16 rounded-[40px] shadow-2xl relative border border-gray-100 paper-texture overflow-hidden mx-auto my-10">
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-indigo-500 to-purple-600"></div>
                <div className="mb-10">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{selectedItem.type}</span>
                    <h3 className="text-3xl md:text-5xl font-display font-black text-gray-900 tracking-tight leading-none mt-2">{selectedItem.title}</h3>
                </div>
                <div className="prose prose-lg prose-indigo max-w-none font-serif">
                    <RichTextRenderer content={selectedItem.content || ''} />
                </div>
            </div>
        );
    };

    // Full screen modes bypass the shell
    if (selectedItem && ['intuition_lab', 'graphing_lab'].includes(selectedItem.type)) {
        return renderContent();
    }

    return (
        <div className="fixed inset-0 bg-[#020617] flex flex-col font-sans overflow-hidden z-[100]">
            
            {/* Header / HUD */}
            <motion.header 
                initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                className="absolute top-6 inset-x-6 h-20 z-50 flex items-center justify-between px-6 bg-gray-900/80 backdrop-blur-md rounded-[24px] border border-white/10 shadow-xl"
            >
                <div className="flex items-center gap-6">
                    <button onClick={onBack} className="p-3 bg-white/5 hover:bg-white/10 rounded-xl text-white transition-colors">
                        <Icons.ArrowLeft />
                    </button>
                    <div className="h-8 w-px bg-white/10" />
                    <div className="flex flex-col">
                        <h2 className="text-sm font-bold text-white uppercase tracking-wider">{course.title}</h2>
                        <div className="flex items-center gap-2 text-[10px] text-indigo-400 font-mono mt-0.5">
                            <span>{module.title}</span>
                            <Icons.CaretRight className="text-[8px] opacity-50" />
                            <span className="text-white/60">{selectedItem?.title}</span>
                        </div>
                    </div>
                </div>

                <button 
                    onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                    className={`p-3 rounded-xl border transition-all ${!isSidebarCollapsed ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-white/5 border-white/10 text-gray-400'}`}
                >
                    <Icons.List />
                </button>
            </motion.header>

            <div className="flex-1 flex overflow-hidden relative pt-28">
                {/* Main Content Area */}
                <main className="flex-1 overflow-y-auto custom-scrollbar relative z-10">
                    {renderContent()}
                </main>

                {/* Sidebar Playlist */}
                <AnimatePresence>
                    {!isSidebarCollapsed && (
                        <motion.aside 
                            initial={{ x: 350, opacity: 0 }} 
                            animate={{ x: 0, opacity: 1 }} 
                            exit={{ x: 350, opacity: 0 }}
                            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                            className="w-[350px] bg-gray-900/90 backdrop-blur-xl border-l border-white/10 flex flex-col z-40 shrink-0"
                        >
                            <div className="p-6 border-b border-white/10">
                                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em]">Module Content</span>
                            </div>
                            <div className="flex-1 overflow-y-auto p-4 space-y-2">
                                {items.map((item) => (
                                    <button 
                                        key={item.id} 
                                        onClick={() => setSelectedItem(item)} 
                                        className={`w-full text-left p-4 rounded-xl transition-all flex items-start gap-4 border ${selectedItem?.id === item.id 
                                            ? 'bg-indigo-600/20 border-indigo-500/50 text-white' 
                                            : 'bg-transparent border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}
                                    >
                                        <div className="mt-0.5 text-lg opacity-80">
                                            {item.type === 'video' ? <Icons.PlayFilled /> : (item.type === 'quiz' ? <Icons.Exam /> : <Icons.FileText />)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold leading-snug line-clamp-2">{item.title}</p>
                                            <p className="text-[9px] font-mono mt-1 opacity-50 uppercase">{item.type.replace('_', ' ')}</p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </motion.aside>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
