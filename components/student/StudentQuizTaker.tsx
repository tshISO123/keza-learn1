
import React, { useMemo, useRef, useState } from 'react';
import { Icons } from '../common/Icons';
import { Button } from '../common/DesignSystem';
import { LatexRenderer } from '../common/Renderers';
import { toast } from '../../services/toast';
import { api } from '../../services/api';
import { useStore, useStudentStore } from '../../services/store';

interface Quiz {
  id: string;
  title: string;
  totalMarks: number;
  questions: any[];
  topic?: string;
  difficulty?: string;
}

interface StudentQuizTakerProps {
  quiz: Quiz;
    topicId?: string;
  onComplete: (result: any) => void;
  onCancel: () => void;
  isEmbedded?: boolean;
}

export const StudentQuizTaker = ({ quiz, topicId, onComplete, onCancel, isEmbedded = false }: StudentQuizTakerProps) => {
    const { currentUser } = useStore();
    const { submitEvidence, logEngagement } = useStudentStore();
    const quizStartRef = useRef(Date.now());
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [result, setResult] = useState<any>(null);

  // --- DATA SANITIZATION (Critical Fix) ---
  // Guaranteed array, even if quiz or quiz.questions is malformed or null
  const safeQuestions = useMemo(() => {
      return (quiz && Array.isArray(quiz.questions)) ? quiz.questions : [];
  }, [quiz]);

  const questionsCount = safeQuestions.length;

  // Immediate escape if data is invalid
  if (questionsCount === 0) {
      return (
          <div className="flex flex-col items-center justify-center h-full p-12 text-center bg-gray-50 dark:bg-white/5 rounded-3xl">
              <Icons.Warning className="text-5xl text-gray-300 mb-4" />
              <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300">No Questions Found</h3>
              <p className="text-gray-500 mb-6">This assessment appears to be empty.</p>
              <Button onClick={onCancel}>Return to Module</Button>
          </div>
      );
  }

  const question = safeQuestions[currentQuestion];
  const isLastQuestion = currentQuestion === questionsCount - 1;
  const isAnswered = answers[currentQuestion] !== undefined && answers[currentQuestion].trim() !== '';

  const handleAnswerChange = (value: string) => {
    setAnswers({ ...answers, [currentQuestion]: value });
  };

  const handleNext = () => {
    if (isLastQuestion) return;
    setCurrentQuestion(prev => prev + 1);
  };

  const handlePrevious = () => {
    if (currentQuestion === 0) return;
    setCurrentQuestion(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!isAnswered && !window.confirm("Submit with empty answer?")) return;
    
    setIsSubmitting(true);
    try {
        const res = await api.quizzes.submit(quiz.id, {
            courseId: 'temp', 
            answers
        });
        setResult(res);
        if (currentUser && topicId) {
            const duration = (Date.now() - quizStartRef.current) / 1000;
            logEngagement(currentUser.id, duration, 'quiz', topicId);
            const achievedObjectiveIds = Array.isArray(res?.achievedObjectiveIds) ? res.achievedObjectiveIds : [];
            achievedObjectiveIds.forEach((objectiveId: string) => {
                submitEvidence(currentUser.id, topicId, {
                    objectiveId,
                    type: 'quiz',
                    confidenceScore: 0.9,
                    context: `Quiz: ${quiz.title}`
                });
            });
        }
        setShowResults(true);
        if (onComplete) onComplete(res);
    } catch (e: any) {
        console.error(e);
        toast.error("Submission Error", "Could not submit quiz.");
        // Fallback for demo
        setResult({
            totalScore: 0,
            feedback: "Error submitting. Please try again.",
            questionFeedback: []
        });
        setShowResults(true);
    } finally {
        setIsSubmitting(false);
    }
  };

  if (showResults && result) {
      return (
          <div className={`h-full overflow-y-auto custom-scrollbar ${isEmbedded ? '' : 'p-6 bg-[#020617]'}`}>
              <div className="max-w-2xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4">
                  
                  {/* Score Card */}
                  <div className="bg-white dark:bg-[#1E293B] rounded-[40px] p-8 text-center shadow-2xl border border-gray-200 dark:border-white/5 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-400 to-emerald-600"></div>
                      <div className="relative z-10">
                        <div className="w-32 h-32 mx-auto bg-gray-50 dark:bg-black/20 rounded-full flex items-center justify-center mb-6 border-[8px] border-gray-100 dark:border-white/5">
                            <span className="text-4xl font-black text-green-600 dark:text-green-400">{Math.round(result.totalScore || 0)}<span className="text-lg text-gray-400">%</span></span>
                        </div>
                        <h2 className="text-3xl font-display font-black text-gray-900 dark:text-white mb-2">Quiz Complete</h2>
                        <p className="text-gray-500 dark:text-gray-400 text-lg leading-relaxed">{result.feedback}</p>
                      </div>
                  </div>

                  {/* Question Breakdown */}
                  <div className="space-y-4">
                      {result.questionFeedback?.map((item: any, i: number) => (
                          <div key={i} className={`p-6 rounded-2xl border-l-4 shadow-sm bg-white dark:bg-[#1E293B] ${item.correct ? 'border-green-500' : 'border-red-500'}`}>
                              <div className="flex justify-between mb-2">
                                  <span className="font-bold text-gray-700 dark:text-white flex items-center gap-2">
                                      {item.correct ? <Icons.CheckCircle className="text-green-500" /> : <Icons.X className="text-red-500" />}
                                      Question {i + 1}
                                  </span>
                                  <span className={`text-xs font-black px-2 py-1 rounded ${item.correct ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{item.score} Marks</span>
                              </div>
                              <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">{item.feedback}</p>
                          </div>
                      ))}
                  </div>

                  <Button onClick={onCancel} className="w-full py-4 shadow-lg text-lg">Return to Course</Button>
              </div>
          </div>
      );
  }

  return (
    <div className={`flex flex-col h-full ${isEmbedded ? 'bg-transparent' : 'bg-[#0B1120] text-white'}`}>
        {/* Header */}
        <div className={`p-6 flex justify-between items-center shrink-0 ${isEmbedded ? 'bg-white dark:bg-[#1E293B] rounded-t-[32px] border-b border-gray-100 dark:border-white/5' : 'border-b border-white/10 bg-[#0F172A]'}`}>
            <div>
                <h2 className={`text-lg font-black font-display uppercase tracking-tight ${isEmbedded ? 'text-gray-900 dark:text-white' : 'text-white'}`}>{quiz.title}</h2>
                <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                    <span className="bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded font-bold">{quiz.topic || 'Assessment'}</span>
                    <span>• {questionsCount} Questions</span>
                </div>
            </div>
            <div className="flex flex-col items-end">
                 <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Progress</span>
                 <div className="text-2xl font-mono font-black text-indigo-500">
                    {currentQuestion + 1}<span className="text-gray-400 text-base">/{questionsCount}</span>
                </div>
            </div>
        </div>

        {/* Content */}
        <div className={`flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar ${isEmbedded ? 'bg-white dark:bg-[#1E293B]' : ''}`}>
            <div className="max-w-3xl mx-auto">
                <div className="mb-8 animate-in slide-in-from-right-8 duration-300" key={currentQuestion}>
                    <div className="flex justify-between items-start mb-6">
                         <span className="inline-block px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-xs font-bold border border-indigo-200 dark:border-indigo-500/30">
                            {question.marks || 1} Marks
                        </span>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{question.type === 'mcq' ? 'Multiple Choice' : 'Open Answer'}</span>
                    </div>
                   
                    <div className={`text-xl md:text-2xl font-medium leading-relaxed font-serif ${isEmbedded ? 'text-gray-800 dark:text-gray-200' : 'text-white'}`}>
                        <LatexRenderer content={question.question || ""} />
                    </div>
                </div>

                {question.type === 'mcq' && question.options ? (
                    <div className="space-y-4">
                        {question.options.map((opt: string, idx: number) => (
                            <button
                                key={idx}
                                onClick={() => handleAnswerChange(opt)}
                                className={`w-full p-5 text-left rounded-2xl border-2 transition-all flex items-center gap-5 group ${
                                    answers[currentQuestion] === opt
                                        ? 'border-indigo-500 bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                                        : isEmbedded 
                                            ? 'border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 hover:border-indigo-400 dark:hover:border-indigo-500 text-gray-700 dark:text-gray-300'
                                            : 'border-white/10 bg-white/5 hover:bg-white/10 text-gray-300'
                                }`}
                            >
                                <span className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm border ${
                                    answers[currentQuestion] === opt 
                                        ? 'border-white bg-white text-indigo-600' 
                                        : isEmbedded ? 'border-gray-300 bg-white text-gray-500' : 'border-white/20'
                                }`}>
                                    {String.fromCharCode(65 + idx)}
                                </span>
                                <span className="text-lg font-medium"><LatexRenderer content={opt} /></span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <textarea 
                        value={answers[currentQuestion] || ''}
                        onChange={(e) => handleAnswerChange(e.target.value)}
                        className={`w-full h-64 border-2 rounded-2xl p-6 text-lg outline-none focus:border-indigo-500 transition-all resize-none shadow-inner ${
                            isEmbedded 
                            ? 'bg-gray-50 dark:bg-black/20 border-gray-200 dark:border-white/10 text-gray-900 dark:text-white' 
                            : 'bg-black/20 border-white/10 text-white'
                        }`}
                        placeholder="Type your answer here..."
                    />
                )}
            </div>
        </div>

        {/* Footer */}
        <div className={`p-6 border-t flex justify-between items-center ${isEmbedded ? 'bg-gray-50 dark:bg-black/20 border-gray-200 dark:border-white/10 rounded-b-[32px]' : 'border-white/10 bg-[#0F172A]'}`}>
            <Button 
                variant="ghost" 
                onClick={handlePrevious} 
                disabled={currentQuestion === 0}
                className={isEmbedded ? 'hover:bg-gray-200 dark:hover:bg-white/5' : 'text-gray-400 hover:text-white hover:bg-white/10'}
            >
                <Icons.ArrowLeft /> Previous
            </Button>
            
            <div className="flex gap-2">
                <div className="flex gap-1">
                    {safeQuestions.map((_, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full transition-colors ${
                            i === currentQuestion ? 'bg-indigo-500 scale-125' : 
                            answers[i] ? 'bg-green-500/50' : 
                            isEmbedded ? 'bg-gray-300 dark:bg-white/10' : 'bg-white/10'
                        }`} />
                    ))}
                </div>
            </div>

            {isLastQuestion ? (
                <Button onClick={handleSubmit} disabled={isSubmitting} className="bg-green-600 hover:bg-green-700 shadow-green-500/20 shadow-lg px-8">
                    {isSubmitting ? 'Submitting...' : 'Finish Quiz'} <Icons.CheckCircle />
                </Button>
            ) : (
                <Button onClick={handleNext} className="px-8 shadow-lg">
                    Next <Icons.ArrowLeft className="rotate-180" />
                </Button>
            )}
        </div>
    </div>
  );
};
