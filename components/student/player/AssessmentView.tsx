
import React, { useState, useEffect } from 'react';
import { Icons } from '../../common/Icons';
import { ModuleItem, Course, QuizQuestion } from '../../../types';
import { StudentQuizTaker } from '../StudentQuizTaker';
import { Button } from '../../common/DesignSystem';
import { api } from '../../../services/api';
import { toast } from '../../../services/toast';

interface AssessmentViewProps {
    item: ModuleItem;
    course: Course;
    topicId?: string;
    onBack: () => void;
}

export const AssessmentView = ({ item, course, topicId, onBack }: AssessmentViewProps) => {
    const [status, setStatus] = useState<'loading' | 'error' | 'ready'>('loading');
    const [quizData, setQuizData] = useState<any>(null);

    // --- DATA FETCHING & NORMALIZATION ---
    useEffect(() => {
        let mounted = true;
        const loadContent = async () => {
            try {
                let questions: QuizQuestion[] = [];
                let quizId = item.linkedQuizId || `temp-quiz-${item.id}`;
                let totalMarks = 0;
                let loadedQuiz = null;

                // 1. Try to fetch strictly linked quiz first
                if (item.linkedQuizId) {
                    try {
                        loadedQuiz = await api.quizzes.fetch(item.linkedQuizId);
                    } catch (e) {
                        console.warn("Linked quiz fetch failed, falling back to embedded data");
                    }
                }
                
                // 2. Normalize and Validate Data
                if (loadedQuiz && Array.isArray(loadedQuiz.questions)) {
                    setQuizData(loadedQuiz);
                    if (mounted) setStatus('ready');
                    return;
                }
                
                // 3. Fallback: Use embedded data from module item
                if (item.quizData && Array.isArray(item.quizData) && item.quizData.length > 0) {
                    questions = item.quizData;
                    totalMarks = questions.reduce((acc, q) => acc + (q.marks || 1), 0);
                    
                    const constructedQuiz = {
                        id: quizId,
                        title: item.title,
                        topic: course.subject,
                        grade: course.grade,
                        difficulty: 'Medium',
                        totalMarks,
                        questions,
                        status: 'published'
                    };
                    
                    if (mounted) {
                        setQuizData(constructedQuiz);
                        setStatus('ready');
                    }
                    return;
                }

                // 4. No valid data found
                if (mounted) setStatus('error');

            } catch (e) {
                console.error("Assessment Load Error", e);
                if (mounted) setStatus('error');
            }
        };
        
        loadContent();
        return () => { mounted = false; };
    }, [item, course]); // Re-run if item/course changes

    const handleComplete = (result: any) => {
        console.log("Quiz completed via Assessment View", result);
    };

    if (status === 'loading') {
        return (
            <div className="h-full flex flex-col items-center justify-center">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Preparing Assessment</p>
            </div>
        );
    }

    if (status === 'error' || !quizData) {
        return (
            <div className="h-full flex flex-col items-center justify-center gap-6 text-center p-8 bg-gray-50 dark:bg-white/5 rounded-3xl m-4">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 text-red-500 rounded-full flex items-center justify-center text-4xl">
                    <Icons.Warning />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">Content Unavailable</h3>
                    <p className="text-gray-500 dark:text-gray-400 mt-2 max-w-md">The assessment data could not be properly loaded. Please contact your teacher.</p>
                </div>
                <Button onClick={onBack} variant="outline">Return to Module</Button>
            </div>
        );
    }

    return (
        <div className="w-full h-full p-4 md:p-8">
            <div className="w-full h-full bg-white dark:bg-[#1E293B] rounded-[32px] shadow-2xl overflow-hidden border border-gray-200 dark:border-white/5 relative">
                <button 
                    onClick={onBack} 
                    className="absolute top-6 right-6 z-50 p-2 bg-gray-100 hover:bg-gray-200 dark:bg-black/20 dark:hover:bg-black/40 rounded-full text-gray-500 transition-colors"
                >
                    <Icons.X />
                </button>
                
                <StudentQuizTaker 
                    quiz={quizData} 
                    topicId={topicId}
                    onComplete={handleComplete} 
                    onCancel={onBack} 
                    isEmbedded={true}
                />
            </div>
        </div>
    );
};
