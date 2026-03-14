
import React, { useState, useEffect } from 'react';
import { Icons } from '../common/Icons';
import { Button, Card, Typography, Input } from '../common/DesignSystem';
import { toast } from '../../services/toast';
import { api } from '../../services/api';
import { motion, AnimatePresence } from 'framer-motion';

interface QuizQuestion {
  questionIndex: number;
  question: string;
  type: 'mcq' | 'open';
  options?: string[];
  correctAnswer: string;
  marks: number;
}

interface Quiz {
  id: string;
  topic: string;
  title: string;
  grade: string;
  difficulty: string;
  totalMarks: number;
  status: 'draft' | 'published' | 'archived';
  questions: QuizQuestion[];
  createdAt: string;
  publishedAt?: string;
}

interface TeacherQuizManagerProps {
  courseId: string;
  grade: string;
  onClose: () => void;
}

const Select = ({ label, value, onChange, options, className }: any) => (
    <div className={`space-y-1.5 w-full ${className || ''}`}>
        {label && <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</label>}
        <select
            value={value}
            onChange={onChange}
            className="block w-full rounded-2xl border-2 border-gray-200 dark:border-white/5 bg-white dark:bg-black/20 p-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-4 focus:ring-indigo-500/5 transition-all"
        >
            {options.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
            ))}
        </select>
    </div>
);

export const TeacherQuizManager = ({
  courseId,
  grade,
  onClose
}: TeacherQuizManagerProps) => {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [selectedQuiz, setSelectedQuiz] = useState<Quiz | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    topic: '',
    difficulty: 'Medium',
    numQuestions: 5,
    title: ''
  });

  useEffect(() => {
    loadQuizzes();
  }, [courseId]);

  const loadQuizzes = async () => {
    setIsLoading(true);
    try {
      const response = await api.quizzes.listForCourse(courseId);
      setQuizzes(Array.isArray(response) ? response : []);
    } catch (error) {
      toast.error('Failed to load quizzes');
      setQuizzes([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!formData.topic.trim()) {
      toast.error('Please enter a quiz topic');
      return;
    }

    setIsGenerating(true);
    try {
      const newQuiz = await api.quizzes.generate({
        courseId,
        topic: formData.topic,
        grade,
        difficulty: formData.difficulty,
        numQuestions: formData.numQuestions,
        title: formData.title || formData.topic
      });

      setQuizzes([newQuiz, ...quizzes]);
      setFormData({ topic: '', difficulty: 'Medium', numQuestions: 5, title: '' });
      setShowGenerateForm(false);
      setSelectedQuiz(newQuiz);

      toast.success(
        'Quiz Generated',
        'Review and publish when ready. Draft mode allows editing.'
      );
    } catch (error: any) {
      console.error('Quiz generation error', error);
      toast.error('Generation Failed', error.message || 'Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePublishQuiz = async (quizId: string) => {
    try {
      const updated = await api.quizzes.publish(quizId);
      setQuizzes(quizzes.map(q => (q.id === quizId ? updated : q)));
      setSelectedQuiz(null);
      toast.success('Quiz Published', 'Students can now take this quiz.');
    } catch (error) {
      toast.error('Publication Failed');
    }
  };

  const handleArchiveQuiz = async (quizId: string) => {
    try {
      const updated = await api.quizzes.archive(quizId);
      setQuizzes(quizzes.map(q => (q.id === quizId ? updated : q)));
      setSelectedQuiz(null);
      toast.success('Quiz Archived', 'Students cannot take archived quizzes.');
    } catch (error) {
      toast.error('Archive Failed');
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (
      !window.confirm(
        'Delete this quiz? This cannot be undone if students have attempted it.'
      )
    ) {
      return;
    }

    try {
      await api.quizzes.delete(quizId);
      setQuizzes(quizzes.filter(q => q.id !== quizId));
      setSelectedQuiz(null);
      toast.success('Quiz Deleted');
    } catch (error: any) {
      toast.error('Cannot Delete', error.message);
    }
  };

  const statusColors = {
    draft: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    published: 'bg-green-50 border-green-200 text-green-700',
    archived: 'bg-gray-50 border-gray-200 text-gray-700'
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-8 flex justify-between items-center">
          <div>
            <Typography.H2 className="text-white mb-1">Quiz Manager</Typography.H2>
            <Typography.Body className="text-purple-100">
              Create and manage quizzes for this course
            </Typography.Body>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:text-purple-200 transition-colors"
          >
            <Icons.X className="text-3xl" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {/* Generate Button */}
          <Button
            onClick={() => setShowGenerateForm(true)}
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 border-none py-4"
            icon={<Icons.Plus />}
          >
            Generate New Quiz
          </Button>

          {/* Generate Form Modal */}
          <AnimatePresence>
            {showGenerateForm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-purple-50 dark:bg-purple-900/20 p-6 rounded-2xl border border-purple-200 dark:border-purple-800"
              >
                <Typography.H3 className="mb-4">Generate Quiz</Typography.H3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Quiz Topic"
                    value={formData.topic}
                    onChange={e => setFormData({ ...formData, topic: e.target.value })}
                    placeholder="e.g., Quadratic Equations"
                  />
                  <Input
                    label="Quiz Title (Optional)"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Leave blank to use topic as title"
                  />
                  <Select
                    label="Difficulty"
                    value={formData.difficulty}
                    onChange={(e: any) => setFormData({ ...formData, difficulty: e.target.value })}
                    options={['Easy', 'Medium', 'Hard']}
                  />
                  <Select
                    label="Number of Questions"
                    value={String(formData.numQuestions)}
                    onChange={(e: any) =>
                      setFormData({ ...formData, numQuestions: parseInt(e.target.value) })
                    }
                    options={['3', '5', '7', '10']}
                  />
                </div>
                <div className="flex gap-3 mt-6">
                  <Button
                    onClick={handleGenerateQuiz}
                    isLoading={isGenerating}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 border-none"
                  >
                    Generate with AI
                  </Button>
                  <Button
                    onClick={() => setShowGenerateForm(false)}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 border-none"
                  >
                    Cancel
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quizzes List */}
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin text-purple-600">
                <Icons.Lightning className="text-4xl" />
              </div>
            </div>
          ) : !quizzes || quizzes.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 dark:bg-gray-800 rounded-2xl">
              <Icons.Exam className="text-6xl text-gray-300 mx-auto mb-4" />
              <Typography.Body className="text-gray-500">
                No quizzes yet. Generate your first quiz above!
              </Typography.Body>
            </div>
          ) : (
            <div className="grid gap-4">
              {quizzes.map(quiz => (
                <motion.div
                  key={quiz.id}
                  layout
                  className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-gray-700 rounded-2xl p-6 cursor-pointer hover:shadow-lg transition-shadow"
                  onClick={() => setSelectedQuiz(quiz)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Typography.H3>{quiz.title}</Typography.H3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColors[quiz.status]}`}
                        >
                          {quiz.status.charAt(0).toUpperCase() + quiz.status.slice(1)}
                        </span>
                      </div>
                      <Typography.Body className="text-gray-500 text-sm">
                        Topic: {quiz.topic} • Grade {quiz.grade} • {quiz.difficulty}
                      </Typography.Body>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-purple-600">
                        {quiz.questions?.length || 0}
                      </div>
                      <Typography.Body className="text-xs text-gray-500">
                        questions ({quiz.totalMarks} marks)
                      </Typography.Body>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  {quiz.status === 'draft' && (
                    <div className="flex gap-2 pt-4 border-t border-gray-100">
                      <Button
                        onClick={e => {
                          e.stopPropagation();
                          handlePublishQuiz(quiz.id);
                        }}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white border-none text-sm"
                      >
                        Publish
                      </Button>
                      <Button
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteQuiz(quiz.id);
                        }}
                        className="flex-1 bg-red-100 hover:bg-red-200 text-red-600 border-none text-sm"
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Detail View */}
        <AnimatePresence>
          {selectedQuiz && (
            <motion.div
              initial={{ x: 400, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 400, opacity: 0 }}
              className="absolute inset-0 bg-white dark:bg-slate-900 rounded-3xl overflow-hidden flex flex-col"
            >
              {/* Detail Header */}
              <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-8 flex justify-between items-start">
                <div>
                  <Typography.H2 className="text-white mb-2">{selectedQuiz.title}</Typography.H2>
                  <Typography.Body className="text-indigo-100">
                    {selectedQuiz.questions?.length || 0} questions • {selectedQuiz.totalMarks} marks •{' '}
                    {selectedQuiz.difficulty}
                  </Typography.Body>
                </div>
                <button
                  onClick={() => setSelectedQuiz(null)}
                  className="text-white hover:text-indigo-200"
                >
                  <Icons.X className="text-2xl" />
                </button>
              </div>

              {/* Questions Preview */}
              <div className="flex-1 overflow-y-auto p-8">
                <div className="space-y-4">
                  {(selectedQuiz.questions || []).map((q, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-50 dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex justify-between mb-2">
                        <Typography.Body className="font-bold">
                          Question {idx + 1}
                        </Typography.Body>
                        <Typography.Body className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                          {q.marks} marks
                        </Typography.Body>
                      </div>
                      <Typography.Body className="mb-3">{q.question}</Typography.Body>
                      {q.type === 'mcq' && q.options && (
                        <div className="space-y-2 ml-4">
                          {q.options.map((opt, i) => (
                            <Typography.Body
                              key={i}
                              className={`text-sm ${
                                String(q.correctAnswer) === String(i)
                                  ? 'text-green-600 font-bold'
                                  : 'text-gray-600'
                              }`}
                            >
                              {String.fromCharCode(65 + i)}) {opt}{' '}
                              {String(q.correctAnswer) === String(i) ? '✓' : ''}
                            </Typography.Body>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Detail Footer */}
              <div className="border-t border-gray-200 dark:border-gray-700 p-6 flex gap-3">
                <Button
                  onClick={() => setSelectedQuiz(null)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 border-none"
                >
                  Back
                </Button>
                {selectedQuiz.status === 'published' && (
                  <Button
                    onClick={() => handleArchiveQuiz(selectedQuiz.id)}
                    className="flex-1 bg-yellow-600 hover:bg-yellow-700 border-none text-white"
                  >
                    Archive
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};
