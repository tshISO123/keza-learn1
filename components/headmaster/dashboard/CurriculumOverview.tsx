
import React, { useState } from 'react';
import { Module } from '../../../types';
import { Icons } from '../../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { useContentStore } from '../../../services/store';
import { toast } from '../../../services/toast';

export const CurriculumOverview = () => {
    // Access content store directly to ensure latest state actions
    const { courses, addModule, deleteModule } = useContentStore();
    const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
    const [isAdding, setIsAdding] = useState(false);
    const [newTopicTitle, setNewTopicTitle] = useState("");

    // Derive selected course from the live store data
    const selectedCourse = courses.find(c => c.id === selectedCourseId);

    const handleAddTopic = () => {
        if (!selectedCourseId || !newTopicTitle.trim()) return;
        
        const newModule: Module = {
            id: `mod-${Date.now()}`,
            title: newTopicTitle.trim(),
            description: "New mastery topic ready for curriculum development.",
            items: [],
            completedCount: 0,
            totalCount: 5,
            imageUrl: "https://images.unsplash.com/photo-1488190211105-8b0e65b80b4e?w=800&auto=format&fit=crop",
            status: 'draft',
            learningObjectives: []
        };

        addModule(selectedCourseId, newModule);
        toast.success("Topic Added", `${newTopicTitle} added to curriculum.`);
        setNewTopicTitle("");
        setIsAdding(false);
    };

    const handleDeleteTopic = (moduleId: string, moduleTitle: string) => {
        if (!selectedCourseId) return;
        
        if (window.confirm(`Are you sure you want to permanently delete "${moduleTitle}"? This cannot be undone.`)) {
            deleteModule(selectedCourseId, moduleId);
            toast.success("Topic Removed", `${moduleTitle} has been deleted.`);
        }
    };

    return (
        <div id="curriculum-overview" className="bg-white dark:bg-keza-dark-surface rounded-[32px] border border-gray-200 dark:border-white/5 shadow-soft p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Icons.Books className="text-indigo-500" /> Curriculum Audit
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Verify that course modules align with required mastery topics.
                    </p>
                </div>
            </div>

            {/* Course Strip */}
            <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar mb-6">
                {courses.map(course => (
                    <button
                        key={course.id}
                        onClick={() => setSelectedCourseId(course.id === selectedCourseId ? null : course.id)}
                        className={`flex-shrink-0 w-64 p-4 rounded-2xl border text-left transition-all group ${
                            selectedCourseId === course.id 
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-500/30' 
                                : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/50'
                        }`}
                    >
                        <div className="flex justify-between items-start mb-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold ${
                                selectedCourseId === course.id ? 'bg-white/20 text-white' : 'bg-white dark:bg-black/20 text-slate-500 shadow-sm'
                            }`}>
                                {course.title.charAt(0)}
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg ${
                                selectedCourseId === course.id ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-500'
                            }`}>
                                Gr {course.grade}
                            </span>
                        </div>
                        <h4 className={`font-bold text-sm truncate mb-1 ${selectedCourseId === course.id ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                            {course.title}
                        </h4>
                        <p className={`text-xs truncate ${selectedCourseId === course.id ? 'text-indigo-100' : 'text-slate-500'}`}>
                            {(course.modules || []).length} Mastery Topics
                        </p>
                    </button>
                ))}
            </div>

            {/* Detailed Module View */}
            <AnimatePresence mode="wait">
                {selectedCourse ? (
                    <motion.div 
                        key={selectedCourse.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-slate-50 dark:bg-black/20 rounded-3xl p-6 border border-slate-100 dark:border-white/5"
                    >
                        <div className="flex justify-between items-end mb-6">
                            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                                Mastery Tracking Scope ({(selectedCourse.modules || []).length} Topics)
                            </h4>
                            {(selectedCourse.modules || []).length < 3 && (
                                <span className="text-[10px] font-bold text-orange-500 bg-orange-50 px-2 py-1 rounded border border-orange-100 flex items-center gap-1">
                                    <Icons.Warning /> Low Topic Count
                                </span>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {(selectedCourse.modules || []).map((mod, idx) => (
                                <div key={mod.id} className="bg-white dark:bg-[#1E293B] p-4 rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm hover:shadow-md transition-all relative overflow-hidden group">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-indigo-500"></div>
                                    
                                    {/* Delete Button - Optimized for Touch & Click reliability */}
                                    <div 
                                        className="absolute top-2 right-2 z-50 cursor-pointer p-2 bg-white/90 hover:bg-red-500 hover:text-white text-gray-400 rounded-lg shadow-sm border border-gray-200 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100 transform hover:scale-110 active:scale-95"
                                        onClick={(e) => { 
                                            e.stopPropagation(); 
                                            e.preventDefault();
                                            handleDeleteTopic(mod.id, mod.title); 
                                        }}
                                        title="Delete Topic"
                                    >
                                        <Icons.Trash className="text-xs pointer-events-none" />
                                    </div>

                                    <div className="flex items-center gap-3 mb-2 pr-8">
                                        <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-black border border-indigo-100 dark:border-indigo-500/30 shrink-0">
                                            {idx + 1}
                                        </span>
                                        <h5 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-1">{mod.title}</h5>
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                                        {mod.description || "Core competency module."}
                                    </p>
                                    <div className="pt-3 border-t border-slate-50 dark:border-white/5 flex gap-2 justify-between items-center">
                                        <span className="px-2 py-1 rounded bg-slate-100 dark:bg-white/5 text-[9px] font-bold text-slate-500 uppercase tracking-wide">
                                            {(mod.items || []).length} Resources
                                        </span>
                                        <div className="flex items-center gap-1 text-[9px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                                            <Icons.ChartBar /> Tracked
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {/* Add Topic Card */}
                            {isAdding ? (
                                <div className="bg-indigo-50 dark:bg-indigo-900/10 p-4 rounded-2xl border-2 border-indigo-200 dark:border-indigo-500/30 shadow-inner flex flex-col gap-2 animate-in fade-in zoom-in-95">
                                    <input 
                                        autoFocus
                                        value={newTopicTitle}
                                        onChange={(e) => setNewTopicTitle(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
                                        placeholder="Topic Name (e.g. Calculus)"
                                        className="bg-white dark:bg-black/20 p-2 rounded-lg text-sm font-bold border border-indigo-100 dark:border-white/10 outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white"
                                    />
                                    <div className="flex gap-2 mt-1">
                                        <button 
                                            onClick={() => setIsAdding(false)} 
                                            className="flex-1 py-1.5 text-xs font-bold text-slate-500 bg-slate-200 dark:bg-white/10 rounded-lg hover:bg-slate-300"
                                        >
                                            Cancel
                                        </button>
                                        <button 
                                            onClick={handleAddTopic}
                                            className="flex-1 py-1.5 text-xs font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-sm"
                                        >
                                            Add
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => setIsAdding(true)}
                                    className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-white/10 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 transition-all text-slate-400 hover:text-indigo-500 gap-2 h-full min-h-[140px]"
                                >
                                    <div className="w-10 h-10 rounded-full bg-white dark:bg-white/5 shadow-sm flex items-center justify-center text-xl">
                                        <Icons.Plus />
                                    </div>
                                    <span className="text-xs font-bold uppercase tracking-widest">Add New Topic</span>
                                </button>
                            )}
                        </div>
                    </motion.div>
                ) : (
                    <motion.div 
                        initial={{ opacity: 0 }} 
                        animate={{ opacity: 1 }}
                        className="text-center py-12 border-2 border-dashed border-slate-200 dark:border-white/5 rounded-3xl bg-slate-50/50 dark:bg-white/5"
                    >
                        <Icons.BookOpen className="text-4xl text-slate-300 mx-auto mb-2" />
                        <p className="text-sm font-medium text-slate-400">Select a course above to view its topic breakdown.</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
