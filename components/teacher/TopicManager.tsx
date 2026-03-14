import React, { useState, useEffect } from 'react';
import { useStore } from '../../services/store';
import { Icons } from '../common/Icons';
import { Module } from '../../types';
import { toast } from '../../services/toast';
import { motion } from 'framer-motion';

export const TopicManager = ({ onClose, courseId }: { onClose: () => void, courseId: string }) => {
  const { addModule, deleteModule, courses } = useStore();
  const currentCourse = courses.find(c => c.id === courseId);
  
  // Local state initialized from existing course modules
  const [localTopics, setLocalTopics] = useState<string[]>([]);
  const [newTopicInput, setNewTopicInput] = useState('');

  useEffect(() => {
      if (currentCourse) {
          setLocalTopics(currentCourse.modules.map(m => m.title));
      }
  }, [currentCourse]);

  const handleAddTopic = () => {
      if (newTopicInput.trim()) {
          const topicName = newTopicInput.trim();
          
          if (localTopics.includes(topicName)) {
              toast.warning("Duplicate", "This topic already exists.");
              return;
          }

          // Optimistically update local list
          setLocalTopics([...localTopics, topicName]);
          
          // Immediately sync to store as a new Module
          const newModule: Module = {
              id: `mod-quick-${Date.now()}`,
              title: topicName,
              description: `Mastery tracking for ${topicName}`,
              imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop',
              completedCount: 0,
              totalCount: 5,
              items: [],
              status: 'draft',
              learningObjectives: []
          };
          addModule(courseId, newModule);
          toast.success("Topic Added", "New mastery column created.");
          
          setNewTopicInput('');
      }
  };

  const handleRemoveTopic = (topicName: string) => {
      if (confirm(`Remove "${topicName}"? This will delete the module and all its content.`)) {
          const moduleToDelete = currentCourse?.modules.find(m => m.title === topicName);
          if (moduleToDelete) {
              deleteModule(courseId, moduleToDelete.id);
              setLocalTopics(localTopics.filter(t => t !== topicName));
              toast.success("Topic Removed");
          }
      }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[60] p-4 animate-in fade-in duration-200">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-white dark:bg-[#1E293B] rounded-[32px] shadow-2xl max-w-lg w-full p-8 border border-gray-200 dark:border-white/5"
      >
        <div className="flex justify-between items-start mb-6">
            <div>
                <h3 className="text-xl font-display font-black text-gray-900 dark:text-white flex items-center gap-2">
                    <Icons.Table className="text-indigo-500" /> Mastery Topics
                </h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm mt-1 font-medium">
                    Add or remove modules to update the mastery grid columns.
                </p>
            </div>
            <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors rounded-full hover:bg-gray-100 dark:hover:bg-white/5">
                <Icons.X />
            </button>
        </div>

        <div className="flex gap-2 mb-6">
            <div className="flex-1 relative group">
                <Icons.Plus className="absolute left-3 top-3 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <input 
                    type="text" 
                    value={newTopicInput}
                    onChange={(e) => setNewTopicInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddTopic()}
                    placeholder="E.g. Algebraic Functions"
                    className="w-full bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white transition-all"
                    autoFocus
                />
            </div>
            <button 
                onClick={handleAddTopic}
                disabled={!newTopicInput.trim()}
                className="bg-indigo-600 text-white px-5 py-2 rounded-xl hover:bg-indigo-700 disabled:opacity-50 font-bold text-xs uppercase tracking-wide transition-all shadow-md"
            >
                Add
            </button>
        </div>

        <div className="max-h-[300px] overflow-y-auto border border-gray-100 dark:border-white/5 rounded-2xl bg-gray-50/50 dark:bg-black/20 custom-scrollbar p-2">
            {localTopics.length === 0 ? (
                <div className="text-center py-12 text-gray-400 text-sm flex flex-col items-center opacity-60">
                    <Icons.Books className="text-3xl mb-2" />
                    <span>No topics defined yet.</span>
                </div>
            ) : (
                <ul className="space-y-2">
                    {localTopics.map((topic, idx) => (
                        <motion.li 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            key={idx} 
                            className="flex justify-between items-center p-3 bg-white dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 group hover:border-indigo-200 dark:hover:border-indigo-500/30 transition-all"
                        >
                            <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{topic}</span>
                            <button 
                                onClick={() => handleRemoveTopic(topic)} 
                                className="text-gray-300 hover:text-red-500 p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                                title="Remove Topic"
                            >
                                <Icons.Trash className="text-sm" />
                            </button>
                        </motion.li>
                    ))}
                </ul>
            )}
        </div>

        <div className="flex justify-end pt-6 border-t border-gray-100 dark:border-white/5 mt-6">
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-gray-900 dark:bg-white text-white dark:text-black font-black text-xs uppercase tracking-widest rounded-xl hover:scale-105 transition-all shadow-lg"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
};