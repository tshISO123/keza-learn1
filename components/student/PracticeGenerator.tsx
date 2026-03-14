
import React, { useState } from 'react';
import { Icons } from '../common/Icons';
import { Course, QuizQuestion } from '../../types';
import { api } from '../../services/api'; // Use API, not geminiService directly
import { Button, Card, Typography } from '../common/DesignSystem';
import { LatexRenderer } from '../common/Renderers';
import { toast } from '../../services/toast';

interface PracticeGeneratorProps {
    course: Course;
    onGenerate: (questions: QuizQuestion[], topicTitle: string) => void;
    onCancel: () => void;
}

export const PracticeGenerator = ({ course, onGenerate, onCancel }: PracticeGeneratorProps) => {
    const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
    const [isGenerating, setIsGenerating] = useState(false);

    const toggleTopic = (topic: string) => {
        if (selectedTopics.includes(topic)) {
            setSelectedTopics(selectedTopics.filter(t => t !== topic));
        } else {
            setSelectedTopics([...selectedTopics, topic]);
        }
    };

    const handleSelectAll = () => {
        if (selectedTopics.length === course.modules.length) {
            setSelectedTopics([]);
        } else {
            setSelectedTopics(course.modules.map(m => m.title));
        }
    };

    const handleGenerate = async () => {
        if (selectedTopics.length === 0) return;
        setIsGenerating(true);
        try {
            const combinedTopic = selectedTopics.join(', ');
            // Updated: Call backend API which handles Billing and Caching
            const questions = await api.assessment.generate(combinedTopic, course.grade, 'Medium');
            
            if (questions && questions.length > 0) {
                // Ensure questions have marks if not present
                const validatedQuestions = questions.map((q: any) => ({
                    ...q,
                    marks: q.marks || (q.type === 'open' ? 5 : 2)
                }));
                onGenerate(validatedQuestions, selectedTopics.length > 1 ? "Custom Exam Practice" : selectedTopics[0]);
            } else {
                toast.error("Generation Failed", "Could not generate questions. Please try again.");
            }
        } catch (error: any) {
            console.error("Quiz generation error", error);
            if (error.status === 402) {
                toast.error("Limit Reached", "School credit quota exceeded. Please contact your admin.");
            } else {
                toast.error("System Error", "An error occurred while generating the practice session.");
            }
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="animate-in fade-in zoom-in-95 duration-300">
            <Card className="max-w-3xl mx-auto p-8 border-keza-primary-100 dark:border-keza-primary-900/30">
                <div className="flex justify-between items-start mb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="bg-purple-100 text-purple-700 p-2 rounded-xl"><Icons.Exam /></span>
                            <Typography.H3>Exam Practice Generator</Typography.H3>
                        </div>
                        <Typography.Body className="text-gray-500">
                            Select the topics you want to practice. Keza will generate South African Exam Standard questions, including past paper style problems.
                        </Typography.Body>
                    </div>
                    <button onClick={onCancel} className="text-gray-400 hover:text-gray-600"><Icons.X /></button>
                </div>

                <div className="mb-6">
                    <div className="flex justify-between items-center mb-3">
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Available Topics</span>
                        <button onClick={handleSelectAll} className="text-xs font-bold text-keza-primary-600 hover:underline">
                            {selectedTopics.length === course.modules.length ? 'Deselect All' : 'Select All'}
                        </button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                        {course.modules.length === 0 ? (
                            <div className="col-span-2 text-center py-8 text-gray-400 italic bg-gray-50 rounded-xl border border-dashed border-gray-200">
                                No topics available in this course yet.
                            </div>
                        ) : (
                            course.modules.map(mod => (
                                <div 
                                    key={mod.id}
                                    onClick={() => toggleTopic(mod.title)}
                                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between group ${selectedTopics.includes(mod.title) ? 'border-keza-primary-500 bg-keza-primary-50/50' : 'border-gray-100 hover:border-gray-200 bg-white'}`}
                                >
                                    <div className={`font-bold text-sm leading-relaxed ${selectedTopics.includes(mod.title) ? 'text-keza-primary-800' : 'text-gray-600'}`}>
                                        <LatexRenderer content={mod.title} />
                                    </div>
                                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors shrink-0 ml-4 ${selectedTopics.includes(mod.title) ? 'border-keza-primary-500 bg-keza-primary-500' : 'border-gray-300'}`}>
                                        {selectedTopics.includes(mod.title) && <Icons.Check className="text-white text-xs" />}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                    <Button 
                        onClick={handleGenerate}
                        disabled={selectedTopics.length === 0 || isGenerating}
                        className="w-full py-4 text-lg shadow-lg"
                        icon={isGenerating ? undefined : <Icons.MagicWand />}
                    >
                        {isGenerating ? 'Generating Questions...' : `Start Practice Session (${selectedTopics.length})`}
                    </Button>
                    <p className="text-center text-xs text-gray-400">
                        <Icons.Lightning className="inline mr-1 text-yellow-500" />
                        AI will mark your answers and provide instant feedback to improve your mastery.
                    </p>
                </div>
            </Card>
        </div>
    );
};
