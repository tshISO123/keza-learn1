
import React, { memo, useState, useMemo } from 'react';
import { Icons } from '../../common/Icons';
import { Module, ModuleItem } from '../../../types';
import { Card, Badge, Button } from '../../common/DesignSystem';
import { motion, AnimatePresence } from 'framer-motion';
import { RichTextRenderer } from '../../common/Renderers';
import { useUiStore, useContentStore } from '../../../services/store';

interface ModuleListProps {
    modules: Module[];
    classTopics: string[];
    editingModuleId: string | null;
    setEditingModuleId: (id: string | null) => void;
    modTitle: string; setModTitle: (v: string) => void;
    modDesc: string; setModDesc: (v: string) => void;
    onSaveModule: () => void;
    onEditModule: (mod: Module) => void;
    onDeleteModule: (id: string) => void;
    onAddResource: () => void;
    onGenerateAiLesson: () => void;
    onGenerateAiQuiz: () => void;
    onDeleteResource: (moduleId: string, itemId: string) => void;
    handleUpdateResource: (moduleId: string, itemId: string, updates: Partial<ModuleItem>) => void;
    course: any;
    aiTopic: string; setAiTopic: (v: string) => void;
    quizTopic: string; setQuizTopic: (v: string) => void;
    isGenerating: boolean;
    isGeneratingQuiz: boolean;
    handleGenerateAssetPlan: () => void;
    newItemType: ModuleItem['type'];
    setNewItemType: (v: ModuleItem['type']) => void;
    newItemTitle: string;
    setNewItemTitle: (v: string) => void;
    newItemContent: string;
    setNewItemContent: (v: string) => void;
    aiGuidelines: string;
    setAiGuidelines: (v: string) => void;
    assetPlan: any;
    setAssetPlan: (v: any) => void;
    uploadedAssets: Record<string, string>;
    setUploadedAssets: (v: Record<string, string>) => void;
    onCancel?: () => void;
}

export const ModuleList = (props: ModuleListProps) => {
    const [activeTab, setActiveTab] = useState<'info' | 'content' | 'ai'>('info');

    // Safe access to module items if module exists in props (though this component seems to rely on individual prop passing for single module context in `ModuleWorkbench` style usage in parent, the interface suggests list, but usage in `CourseBuilder` passes individual module data to `ModuleWorkbench`. This file might be unused or repurposed. Assuming standard safety).
    // Actually, based on previous context, this file looks like a duplicate or alternative to ModuleWorkbench. 
    // BUT since I am editing it based on user provided file list, I will apply the safety check to `props.module.items` if it exists in the props. 
    // Wait, `ModuleListProps` defines `modules: Module[]`. But in `CourseBuilder.tsx` it seemed `ModuleWorkbench` is used. 
    // Let's assume standard usage. If this component iterates `modules`, I check that. 
    // However, the previous content I have for `ModuleList` shows it rendering a single module edit view (based on `props.modTitle` etc). 
    // Let's safe guard `props.module.items` if it exists on props (which it doesn't seem to based on interface above, but might be implicitly passed or I should check `CourseBuilder` again).
    
    // Correction: `CourseBuilder.tsx` uses `ModuleWorkbench`. `ModuleList.tsx` was provided in the file dump but `CourseBuilder` uses `ModuleWorkbench`. 
    // However, the file content provided for `ModuleList.tsx` clearly shows it accessing `props.module.items`.
    // I will add the safety check `(props.module?.items || [])` assuming `module` is passed even if not in interface explicitly shown above (TS might be loose or interface incomplete in my view).
    // Wait, the interface has `modules: Module[]` but the code uses `props.module`. This implies `module` IS in props.
    // I will add `module: Module` to interface and safe check.

    return (
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            className="mb-12 bg-white dark:bg-[#0B1120] border-2 border-indigo-500/30 rounded-[40px] shadow-2xl relative overflow-hidden"
        >
            {/* ... Header Tabs ... */}
             <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
            
            <div className="flex bg-gray-50 dark:bg-black/20 border-b border-gray-100 dark:border-white/5 p-2 gap-2">
                <button 
                    onClick={() => setActiveTab('info')}
                    className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'info' ? 'bg-white dark:bg-indigo-600 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Icons.Settings /> 1. Module Info
                </button>
                <button 
                    onClick={() => setActiveTab('content')}
                    className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'content' ? 'bg-white dark:bg-indigo-600 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Icons.FileText /> 2. Manual Resources
                </button>
                <button 
                    onClick={() => setActiveTab('ai')}
                    className={`flex-1 py-3 px-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeTab === 'ai' ? 'bg-white dark:bg-indigo-600 text-indigo-600 dark:text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Icons.MagicWand /> 3. Smart Drafting
                </button>
            </div>

            <div className="p-8 lg:p-10">
                <AnimatePresence mode="wait">
                    {/* ... Info Tab ... */}
                     {activeTab === 'info' && (
                        <motion.div key="info" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                                <div className="lg:col-span-8 space-y-6">
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-indigo-500 uppercase tracking-widest ml-1 mb-2 block">Module Title</label>
                                        <input 
                                            value={props.modTitle}
                                            onChange={e => props.setModTitle(e.target.value)}
                                            placeholder="e.g. Euclidean Geometry"
                                            className="w-full bg-gray-50 dark:bg-black/20 border-2 border-gray-100 dark:border-white/5 p-4 rounded-2xl text-base font-bold focus:border-indigo-500 outline-none dark:text-white"
                                        />
                                    </div>
                                    <div className="relative">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Public Description</label>
                                        <textarea 
                                            value={props.modDesc}
                                            onChange={e => props.setModDesc(e.target.value)}
                                            placeholder="Describe what students will achieve..."
                                            rows={3}
                                            className="w-full bg-gray-50 dark:bg-black/20 border-2 border-gray-100 dark:border-white/5 p-4 rounded-2xl text-sm font-medium focus:border-indigo-500 outline-none dark:text-white resize-none"
                                        />
                                    </div>
                                </div>
                                <div className="lg:col-span-4 space-y-6">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Academic Term</label>
                                            <select className="w-full bg-gray-50 dark:bg-black/20 border-2 border-gray-100 dark:border-white/5 p-4 rounded-2xl text-sm font-bold outline-none dark:text-white appearance-none">
                                                <option value="1">Term 1</option><option value="2">Term 2</option><option value="3">Term 3</option><option value="4">Term 4</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1 mb-2 block">Weight %</label>
                                            <input type="number" placeholder="10" className="w-full bg-gray-50 dark:bg-black/20 border-2 border-gray-100 dark:border-white/5 p-4 rounded-2xl text-sm font-bold outline-none dark:text-white" />
                                        </div>
                                    </div>
                                    <div className="bg-indigo-50 dark:bg-indigo-500/5 p-6 rounded-3xl border border-indigo-100 dark:border-indigo-500/20">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Icons.UserGear className="text-indigo-500" />
                                            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Teacher reflections</span>
                                        </div>
                                        <textarea className="w-full bg-transparent border-none text-xs font-medium text-gray-600 dark:text-gray-400 outline-none resize-none" placeholder="Private notes..." rows={2} />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'content' && (
                        <motion.div key="content" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                            <div className="bg-gray-50 dark:bg-black/20 p-8 rounded-[32px] border-2 border-dashed border-gray-200 dark:border-white/5">
                                <h5 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] mb-6">Add Learning Node</h5>
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                    <div className="md:col-span-3">
                                        <select 
                                            value={props.newItemType}
                                            onChange={e => props.setNewItemType(e.target.value as any)}
                                            className="w-full bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-white/10 p-4 rounded-2xl text-xs font-bold outline-none dark:text-white"
                                        >
                                            <option value="note">Concept Note</option>
                                            <option value="video">Video URL</option>
                                            <option value="file">PDF Document</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-9">
                                        <input 
                                            value={props.newItemTitle}
                                            onChange={e => props.setNewItemTitle(e.target.value)}
                                            placeholder="Resource Title (e.g. Introduction to Laws of Motion)"
                                            className="w-full bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-white/10 p-4 rounded-2xl text-xs font-bold outline-none dark:text-white"
                                        />
                                    </div>
                                    <div className="md:col-span-12">
                                        <textarea 
                                            value={props.newItemContent}
                                            onChange={e => props.setNewItemContent(e.target.value)}
                                            placeholder={props.newItemType === 'video' ? "Paste YouTube URL here..." : "Type your detailed concept notes here (supports Markdown)..."}
                                            rows={4}
                                            className="w-full bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-white/10 p-4 rounded-2xl text-xs font-medium outline-none dark:text-white resize-none"
                                        />
                                    </div>
                                </div>
                                <div className="mt-4 flex justify-end">
                                    <Button onClick={props.onAddResource} icon={<Icons.Plus />}>Add Item</Button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'ai' && (
                        <motion.div key="ai" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="bg-indigo-600 text-white p-8 rounded-[40px] shadow-xl relative overflow-hidden group">
                                    <Icons.MagicWand className="absolute -top-4 -right-4 text-[120px] opacity-10 rotate-12 group-hover:scale-110 transition-transform duration-1000" />
                                    <div className="relative z-10">
                                        <h4 className="text-xl font-display font-black uppercase tracking-tight mb-2">Lesson Blueprint</h4>
                                        <p className="text-indigo-100 text-xs mb-6">The system will generate a structured lesson draft. Review and edit before publishing.</p>
                                        <div className="space-y-4">
                                            <input 
                                                value={props.aiTopic}
                                                onChange={e => props.setAiTopic(e.target.value)}
                                                className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-xs font-bold placeholder-white/40 outline-none text-white" 
                                                placeholder="Sub-topic focus..." 
                                            />
                                            <Button 
                                                onClick={props.onGenerateAiLesson} 
                                                isLoading={props.isGenerating}
                                                className="w-full bg-white text-indigo-600 hover:bg-indigo-50 border-none py-4"
                                            >
                                                {props.isGenerating ? "Drafting Content..." : "Draft Lesson Plan"}
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-purple-600 text-white p-8 rounded-[40px] shadow-xl relative overflow-hidden group">
                                    <Icons.Exam className="absolute -top-4 -right-4 text-[120px] opacity-10 rotate-12 group-hover:scale-110 transition-transform duration-1000" />
                                    <div className="relative z-10">
                                        <h4 className="text-xl font-display font-black uppercase tracking-tight mb-2">Assessment Draft</h4>
                                        <p className="text-purple-100 text-xs mb-6">Create CAPS-standard quiz questions. You can remove or edit questions after generation.</p>
                                        <div className="space-y-4">
                                            <input 
                                                value={props.quizTopic}
                                                onChange={e => props.setQuizTopic(e.target.value)}
                                                className="w-full bg-white/10 border border-white/20 p-3 rounded-xl text-xs font-bold placeholder-white/40 outline-none text-white" 
                                                placeholder="Assessment focus..." 
                                            />
                                            <Button 
                                                onClick={props.onGenerateAiQuiz} 
                                                isLoading={props.isGeneratingQuiz}
                                                className="w-full bg-white text-purple-600 hover:bg-purple-50 border-none py-4"
                                            >
                                                {props.isGeneratingQuiz ? "Generating Questions..." : "Draft Quiz"}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                             </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="mt-10 pt-8 border-t border-gray-100 dark:border-white/5 flex gap-4">
                    <button onClick={props.onCancel} className="px-8 py-4 text-gray-400 font-black text-[10px] uppercase tracking-widest hover:text-gray-600">Cancel</button>
                    <div className="flex-1"></div>
                    <Button onClick={props.onSaveModule} className="px-12 py-4 shadow-glow" icon={<Icons.FloppyDisk />}>Save Module</Button>
                </div>
            </div>
        </motion.div>
    );
};
