
import React, { useState, useMemo, useEffect } from 'react';
import { Icons } from '../common/Icons';
import { Course, Student, QuizQuestion } from '../../types'; 
import { Button } from '../common/DesignSystem';
import { PastPaperLibrary } from './PastPaperLibrary';
import { StudentQuizTaker } from './StudentQuizTaker';
import { useUiStore } from '../../services/store';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../../services/api';
import { toast } from '../../services/toast';
import { ErrorBanner } from '../common/ErrorBanner';
import { EmptyState } from '../common/DesignSystem'; 
import { getEnabledSubjectToolIds } from '../../registry';

interface Quiz {
    id: string;
    title: string;
    topic: string;
    grade: string;
    difficulty: string;
    totalMarks: number;
    questions: any[];
    status: 'draft' | 'published';
}

const resolveIntuitionTopic = (course: Course) => {
    const subject = (course.subject || '').toLowerCase();
    const title = (course.title || '').toLowerCase();

    if (subject.includes('trig') || title.includes('trig')) return 'Trig Masterclass';
    if (subject.includes('congru') || title.includes('congru') || subject.includes('geometry')) return 'Congruency Masterclass';
    return 'Parabola Masterclass';
};

export const StudentCourseView = ({ course, student, onBack }: { course: Course | undefined, student: Student, onBack: () => void }) => {
    const { navigateTo, setPreview } = useUiStore();
    const [toolsOpen, setToolsOpen] = useState(false);
    const [showPapers, setShowPapers] = useState(false);
    const [takingQuiz, setTakingQuiz] = useState<Quiz | null>(null);
    const [publishedQuizzes, setPublishedQuizzes] = useState<Quiz[]>([]);
    const [quizzesLoading, setQuizzesLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const normalizedSubjectId = useMemo(
        () => (course?.subject || '').toLowerCase().trim().replace(/\s+/g, '-'),
        [course?.subject]
    );

    const enabledToolIds = useMemo(() => {
        if (!course?.id || !normalizedSubjectId) return [] as string[];
        return getEnabledSubjectToolIds(normalizedSubjectId, course.id);
    }, [course?.id, normalizedSubjectId]);

    const hasAnySubjectToolsEnabled = enabledToolIds.length > 0;
    const canUseGraphingTool = enabledToolIds.includes('updateCanvas');

    // --- SAFETY GUARD ---
    if (!course) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-[#020617] text-white">
                <div className="bg-white/5 p-8 rounded-3xl text-center border border-white/10">
                    <Icons.Warning className="text-4xl text-amber-500 mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">Course Not Found</h3>
                    <p className="text-gray-400 mb-6 text-sm">The course you are looking for does not exist or has been removed.</p>
                    <Button onClick={onBack}>Return to Dashboard</Button>
                </div>
            </div>
        );
    }

    // Simple safety check: ensure modules is an array
    const modules = Array.isArray(course.modules) ? course.modules : [];

    // Calculate next logical module
    const nextModule = useMemo(() => {
        if (!modules.length) return null;
        return modules.find(m => m.completedCount < m.totalCount) || modules[0];
    }, [modules]);

    // Load published quizzes on mount
    useEffect(() => {
        if (course?.id) {
            loadPublishedQuizzes();
        }
    }, [course?.id]);

    const loadPublishedQuizzes = async () => {
        setQuizzesLoading(true);
        setLoadError(null);
        try {
            const allQuizzes = await api.quizzes.listForCourse(course.id);
            // Ensure response is an array before filtering
            const validQuizzes = Array.isArray(allQuizzes) ? allQuizzes : [];
            setPublishedQuizzes(validQuizzes.filter((q: any) => q.status === 'published'));
        } catch (error: any) {
            console.error('Failed to load quizzes:', error);
            setLoadError('Failed to load quizzes. Please check your connection.');
            setPublishedQuizzes([]); // Safe fallback
        } finally {
            setQuizzesLoading(false);
        }
    };

    const handleTakeQuiz = async (quiz: Quiz) => {
        try {
            // Attempt fetch
            const quizData = await api.quizzes.fetch(quiz.id);
            if (quizData && quizData.questions && quizData.questions.length > 0) {
                 setTakingQuiz(quizData);
            } else {
                 // Try fallback if main fetch returned empty object
                 console.warn("Quiz fetch returned empty questions, trying robust fallback...");
                 // In a real app we might try a different endpoint or cache. 
                 // Here, api.quizzes.fetch should have already handled the fallback logic.
                 toast.error('Quiz content is unavailable.', 'Please contact support.');
            }
        } catch (error) {
            console.error(error);
            toast.error('Failed to load quiz content', 'The quiz data could not be retrieved.');
        }
    };

    const handleQuizComplete = (result: any) => {
        toast.success('Quiz Submitted', `You scored ${Math.round(result.score)}%`);
        setTakingQuiz(null);
        loadPublishedQuizzes();
    };

    // --- RENDERERS ---

    if (showPapers) {
        return <PastPaperLibrary onBack={() => setShowPapers(false)} />;
    }

    if (takingQuiz) {
        return (
            <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 overflow-y-auto">
                <div className="bg-[#020617] rounded-3xl max-w-4xl w-full my-8">
                    <StudentQuizTaker
                        quiz={takingQuiz}
                        onComplete={handleQuizComplete}
                        onCancel={() => setTakingQuiz(null)}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="bg-[#020617] h-screen w-full overflow-y-auto font-sans no-scrollbar selection:bg-indigo-500">
            {/* Cinematic Hero Billboard */}
            <div className="relative h-[52vh] w-full flex flex-col justify-end overflow-hidden shrink-0">
                <motion.div initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 1.5 }} className="absolute inset-0">
                    <img src={course.imageUrl} alt="" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/40 to-transparent"></div>
                </motion.div>

                <div className="absolute top-5 left-5 z-30">
                    <button onClick={onBack} className="p-2.5 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md border border-white/10 text-white transition-all">
                        <Icons.ArrowLeft />
                    </button>
                </div>

                <div className="relative z-10 px-5 md:px-10 lg:px-16 pb-10 max-w-6xl space-y-5">
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                        <span className="inline-block px-3 py-1 rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[10px] font-black uppercase tracking-[0.2em] mb-4">
                            Grade {course.grade}
                        </span>
                        <h1 className="text-3xl sm:text-5xl font-display font-black text-white leading-[1.05] tracking-tight mb-3">
                            {course.title}
                        </h1>
                        <p className="text-gray-300/80 font-medium max-w-2xl">
                            {modules.length} Modules • {Math.round((modules.reduce((acc, mod) => acc + (mod.completedCount || 0), 0) / Math.max(1, modules.reduce((acc, mod) => acc + (mod.totalCount || 0), 0)))*100)}% Complete
                        </p>
                    </motion.div>

                    {/* SINGLE PRIMARY ACTION */}
                    <div className="flex gap-3">
                        {nextModule ? (
                            <button 
                                onClick={() => setPreview({ module: nextModule, course })}
                                className="px-6 py-3.5 bg-white text-black rounded-xl font-black text-xs uppercase tracking-wide flex items-center gap-2.5 hover:scale-105 active:scale-95 transition-all shadow-[0_0_28px_-10px_rgba(255,255,255,0.3)]"
                            >
                                <Icons.PlayFilled className="text-base" /> Resume: {nextModule.title}
                            </button>
                        ) : (
                            <button className="px-6 py-3.5 bg-green-500 text-white rounded-xl font-black text-xs uppercase tracking-wide flex items-center gap-2.5">
                                <Icons.CheckCircle /> Course Complete
                            </button>
                        )}
                        
                        {hasAnySubjectToolsEnabled && (
                            <button 
                                onClick={() => setToolsOpen(!toolsOpen)} 
                                className="px-5 py-3.5 bg-white/10 text-white rounded-xl font-semibold text-xs hover:bg-white/20 border border-white/10 transition-all flex items-center gap-2"
                            >
                                <Icons.Gear /> Tools
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Tools Drawer (Secondary Actions) */}
            <AnimatePresence>
                {toolsOpen && hasAnySubjectToolsEnabled && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-5 md:px-16 bg-[#020617] overflow-hidden">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pb-7">
                            <button onClick={() => navigateTo('tutor_session', course.id)} className="p-3.5 bg-indigo-600/10 border border-indigo-500/20 rounded-xl flex flex-col items-center gap-2 hover:bg-indigo-600/20 transition-colors">
                                <Icons.Brain className="text-indigo-400 text-xl" />
                                <span className="text-xs font-bold text-indigo-200">Chat Tutor</span>
                            </button>
                            <button onClick={() => navigateTo('intuition_lab', course.id, null, resolveIntuitionTopic(course))} className="p-3.5 bg-pink-600/10 border border-pink-500/20 rounded-xl flex flex-col items-center gap-2 hover:bg-pink-600/20 transition-colors">
                                <Icons.Sparkle className="text-pink-400 text-xl" />
                                <span className="text-xs font-bold text-pink-200">Visual Labs</span>
                            </button>
                            {canUseGraphingTool && (
                                <button onClick={() => navigateTo('graphing_lab', course.id)} className="p-3.5 bg-blue-600/10 border border-blue-500/20 rounded-xl flex flex-col items-center gap-2 hover:bg-blue-600/20 transition-colors">
                                    <Icons.Graph className="text-blue-400 text-xl" />
                                    <span className="text-xs font-bold text-blue-200">Graphing</span>
                                </button>
                            )}
                            <button onClick={() => setShowPapers(true)} className="p-3.5 bg-emerald-600/10 border border-emerald-500/20 rounded-xl flex flex-col items-center gap-2 hover:bg-emerald-600/20 transition-colors">
                                <Icons.Books className="text-emerald-400 text-xl" />
                                <span className="text-xs font-bold text-emerald-200">Exam Bank</span>
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Curriculum Grid */}
            <div className="relative z-20 bg-[#020617] px-5 md:px-10 lg:px-16 py-10">
                <div className="mb-8 flex items-end justify-between">
                    <h2 className="text-white font-bold text-xl flex items-center gap-3">
                        <span className="w-1.5 h-6 bg-indigo-500 rounded-full"></span>
                        Course Modules
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {modules.length === 0 ? (
                        <div className="col-span-full">
                            <EmptyState icon={<Icons.Books />} title="Content Loading" description="Curriculum syncing..." />
                        </div>
                    ) : (
                        modules.map((mod, idx) => {
                            const progress = Math.round(((mod.completedCount || 0) / Math.max(1, mod.totalCount || 0)) * 100);
                            const itemsCount = (mod.items || []).length;
                            
                            return (
                                <motion.div 
                                    key={mod.id} 
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: idx * 0.1 }}
                                    onClick={() => setPreview({ module: mod, course })}
                                    className="group relative h-[250px] rounded-2xl overflow-hidden cursor-pointer bg-slate-900 border border-white/10 shadow-lg hover:shadow-2xl transition-all duration-500 hover:-translate-y-1.5"
                                >
                                    {/* Background Image */}
                                    <div className="absolute inset-0">
                                        <img 
                                            src={mod.imageUrl || course.imageUrl} 
                                            alt={mod.title}
                                            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 opacity-90"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>
                                    </div>

                                    {/* Content Overlay */}
                                    <div className="absolute inset-0 p-6 flex flex-col justify-between z-10">
                                        <div className="flex justify-between items-start">
                                            <span className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md flex items-center justify-center text-white font-black text-sm border border-white/10">
                                                {idx + 1}
                                            </span>
                                            <div className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all transform translate-y-4 group-hover:translate-y-0 scale-50 group-hover:scale-100">
                                                <Icons.PlayFilled className="text-lg" />
                                            </div>
                                        </div>

                                        <div>
                                            <h3 className="text-2xl font-display font-black text-white leading-tight mb-2 drop-shadow-md line-clamp-2">{mod.title}</h3>
                                            <p className="text-xs text-slate-300 font-medium line-clamp-2 mb-4 opacity-80">{mod.description || `${itemsCount} logic nodes`}</p>
                                            
                                            {/* Progress Bar */}
                                            <div className="space-y-1.5">
                                                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                                    <span>{itemsCount} Units</span>
                                                    <span className={progress === 100 ? 'text-green-400' : 'text-indigo-400'}>{progress}% Done</span>
                                                </div>
                                                <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                                                    <div className={`h-full rounded-full ${progress === 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${progress}%` }}></div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })
                    )}
                </div>
            </div>

            {/* Published Quizzes Section */}
            <div className="relative z-20 bg-gradient-to-b from-[#020617] to-purple-950/20 px-6 md:px-12 lg:px-20 py-12 border-t border-purple-500/10">
                <div className="mb-8 flex items-end justify-between">
                    <h2 className="text-white font-bold text-xl flex items-center gap-3">
                        <span className="w-1.5 h-6 bg-purple-500 rounded-full"></span>
                        Available Quizzes
                    </h2>
                </div>

                {loadError && (
                    <div className="mb-6">
                        <ErrorBanner message={loadError} onRetry={loadPublishedQuizzes} variant="warning" />
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {quizzesLoading ? (
                        <div className="col-span-full flex justify-center py-8">
                            <div className="animate-spin text-purple-400">
                                <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        </div>
                    ) : !publishedQuizzes || publishedQuizzes.length === 0 ? (
                        <div className="col-span-full py-8 text-center text-gray-500 border border-white/5 rounded-xl border-dashed">
                             <p className="text-sm">No quizzes available for this course yet.</p>
                        </div>
                    ) : (
                        publishedQuizzes.map(quiz => (
                            <motion.div
                                key={quiz.id}
                                whileHover={{ scale: 1.02 }}
                                onClick={() => handleTakeQuiz(quiz)}
                                className="group cursor-pointer relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/40 to-indigo-900/40 border border-purple-500/20 hover:border-purple-500/40 transition-all"
                            >
                                <div className="absolute inset-0 bg-purple-500/5 group-hover:bg-purple-500/10 transition-colors"></div>
                                
                                <div className="relative p-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <h3 className="text-xl font-bold text-white mb-1 line-clamp-2">{quiz.title}</h3>
                                            <p className="text-sm text-purple-200">{quiz.topic}</p>
                                        </div>
                                        <span className="bg-purple-500/20 text-purple-200 text-xs font-bold px-3 py-1 rounded-full border border-purple-500/30">
                                            {quiz.totalMarks} marks
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between mb-6">
                                        <div className="flex gap-2 text-xs">
                                            <span className="bg-indigo-500/20 text-indigo-200 px-2 py-1 rounded border border-indigo-500/30">
                                                Grade {quiz.grade}
                                            </span>
                                            <span className="bg-pink-500/20 text-pink-200 px-2 py-1 rounded border border-pink-500/30">
                                                {quiz.difficulty}
                                            </span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={(event) => { event.stopPropagation(); handleTakeQuiz(quiz); }}
                                        className="w-full px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 group-hover:shadow-lg group-hover:shadow-purple-500/20"
                                    >
                                        <Icons.PlayFilled /> Take Quiz
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};
