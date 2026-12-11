
import React, { useState, useRef } from 'react';
import { Icons } from '../../common/Icons';
import { Module, ModuleItem, LearningObjective, BloomLevel } from '../../../types';
import { Button, Badge } from '../../common/DesignSystem';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '../../../services/toast';
import { api } from '../../../services/api'; 
import { z } from 'zod';

// Validation for Teacher Input
const ObjectiveSchema = z.string().min(10).regex(/^(student can|learner will|demonstrate|analyze|evaluate|create|understand|remember|apply)/i, "Must start with observable action verb (e.g., 'Student can...')");

interface ModuleWorkbenchProps {
    module: Module;
    courseGrade: string;
    onUpdateModule: (title: string, desc: string, status?: 'draft' | 'published', objectives?: LearningObjective[]) => void;
    onDeleteModule: () => void;
    
    // Content Management
    onAddItem: () => void;
    onDeleteItem: (itemId: string) => void;
    
    // Inputs for New Item
    newItemType: ModuleItem['type'];
    setNewItemType: (v: ModuleItem['type']) => void;
    newItemTitle: string;
    setNewItemTitle: (v: string) => void;
    newItemContent: string;
    setNewItemContent: (v: string) => void;
    labPreset: string;
    setLabPreset: (v: string) => void;
    labReflectionPrompt: string;
    setLabReflectionPrompt: (v: string) => void;
    labObjectiveId: string;
    setLabObjectiveId: (v: string) => void;

    // AI Props
    aiTopic: string; setAiTopic: (v: string) => void;
    aiGuidelines: string; setAiGuidelines: (v: string) => void;
    isGenerating: boolean;
    // New: Outline Props
    lessonOutline: { topic: string, sections: any[] } | null;
    outlineStep: 'input' | 'review';
    setOutlineStep: (v: 'input' | 'review') => void;
    handleProposeOutline: () => void;
    handleGenerateContentFromOutline: () => void;
    updateOutlineSection: (idx: number, field: string, val: string) => void;
    removeOutlineSection: (idx: number) => void;
    addOutlineSection: () => void;
    
    quizTopic: string; setQuizTopic: (v: string) => void;
    isGeneratingQuiz: boolean;
    onGenerateQuiz: () => void;

    // Asset Management
    uploadedAssets: Record<string, string>;
    setUploadedAssets: (assets: Record<string, string>) => void;
}

export const ModuleWorkbench = (props: ModuleWorkbenchProps) => {
    const [mode, setMode] = useState<'content' | 'ai' | 'objectives'>('content');
    const [newAssetLabel, setNewAssetLabel] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const manualFileInputRef = useRef<HTMLInputElement>(null);
    const assetFileInputRef = useRef<HTMLInputElement>(null);

    // Objective State
    const [objectives, setObjectives] = useState<LearningObjective[]>(props.module.learningObjectives || []);
    const [newObjDesc, setNewObjDesc] = useState('Student can ');
    const [newObjBloom, setNewObjBloom] = useState<BloomLevel>(BloomLevel.Understand);

    // Safe access to items
    const moduleItems = props.module.items || [];

    const validateAndAddObjective = () => {
        const result = ObjectiveSchema.safeParse(newObjDesc);
        if (result.success === false) {
            toast.error("Format Error", result.error.issues[0].message);
            return;
        }
        
        if (objectives.length >= 10) {
            toast.error("Limit Reached", "Maximum 10 objectives per topic.");
            return;
        }

        const newObj: LearningObjective = {
            id: `obj-${Date.now()}`,
            description: newObjDesc,
            bloomLevel: newObjBloom,
            requiredForMastery: true
        };

        const updated = [...objectives, newObj];
        setObjectives(updated);
        setNewObjDesc('Student can ');
        
        // Critical: If published, warn about invalidation
        if (props.module.status === 'published') {
            toast.warning("Mastery Alert", "Modifying objectives resets student mastery for this topic.");
        }

        // Auto-save
        props.onUpdateModule(props.module.title, props.module.description, props.module.status, updated);
    };

    const removeObjective = (id: string) => {
        const updated = objectives.filter(o => o.id !== id);
        setObjectives(updated);
        
        // DATA CONSISTENCY RULE:
        // If objectives drop below minimum while published, force revert to draft.
        if (props.module.status === 'published' && updated.length < 5) {
            props.onUpdateModule(props.module.title, props.module.description, 'draft', updated);
            toast.error("Unpublished", "Topic reverted to Draft. Minimum 5 objectives required.");
        } else {
             props.onUpdateModule(props.module.title, props.module.description, props.module.status, updated);
        }
    };

    const handlePublishToggle = () => {
        if (props.module.status === 'published') {
            props.onUpdateModule(props.module.title, props.module.description, 'draft', objectives);
            toast.info("Unpublished", "Module moved back to draft.");
        } else {
            // Validate Constraints
            if (objectives.length < 5) {
                toast.error("Cannot Publish", `Minimum 5 objectives required (Current: ${objectives.length}).`);
                return;
            }
            if (objectives.length > 10) {
                 toast.error("Cannot Publish", "Maximum 10 objectives exceeded.");
                 return;
            }
            props.onUpdateModule(props.module.title, props.module.description, 'published', objectives);
            toast.success("Published", "Topic is live. Mastery tracking enabled.");
        }
    };

    const handleAssetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && newAssetLabel) {
            setIsUploading(true);
            try {
                const response = await api.uploadFile(file);
                if (response.url) {
                    props.setUploadedAssets({
                        ...props.uploadedAssets,
                        [newAssetLabel]: response.url
                    });
                    setNewAssetLabel('');
                    toast.success("Asset Uploaded", "Image is ready for AI context.");
                }
            } catch (err) {
                toast.error("Upload Failed", "Could not upload asset.");
            } finally {
                setIsUploading(false);
            }
        }
    };

    const handleManualResourceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                toast.error("File Too Large", "Maximum file size is 10MB");
                return;
            }
            
            setIsUploading(true);
            try {
                const response = await api.uploadFile(file);
                if (response.url) {
                    props.setNewItemContent(response.url);
                    if (!props.newItemTitle) {
                        props.setNewItemTitle(file.name);
                    }
                    toast.success("File Uploaded", "Document attached successfully.");
                }
            } catch (err) {
                toast.error("Upload Failed", "Could not attach file.");
            } finally {
                setIsUploading(false);
            }
        }
    };

    const removeAsset = (label: string) => {
        const newAssets = { ...props.uploadedAssets };
        delete newAssets[label];
        props.setUploadedAssets(newAssets);
    };

    return (
        <div className="h-full flex flex-col bg-slate-50 dark:bg-[#020617] overflow-hidden">
            {/* 1. Module Header */}
            <div className="p-6 lg:p-8 bg-white dark:bg-[#0B1120] border-b border-slate-200/80 dark:border-white/5 shrink-0">
                <div className="flex justify-between items-start mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 rounded-xl flex items-center justify-center text-xl">
                            <Icons.BookOpen />
                        </div>
                        <div>
                            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-[0.2em]">Active Module</span>
                            <div className="flex items-center gap-3">
                                <h2 className="text-xl font-semibold text-slate-900 dark:text-white leading-none mt-1">
                                    {props.module.title || "Untitled Module"}
                                </h2>
                                <Badge color={props.module.status === 'published' ? 'success' : 'warning'}>
                                    {props.module.status}
                                </Badge>
                            </div>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <button 
                             onClick={handlePublishToggle}
                             className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                                 props.module.status === 'published' 
                                 ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                                 : 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
                             }`}
                        >
                            {props.module.status === 'published' ? 'Unpublish' : 'Publish Topic'}
                        </button>
                        <button 
                            onClick={props.onDeleteModule}
                            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors"
                            title="Delete Module"
                        >
                            <Icons.Trash />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Title</label>
                        <input 
                            value={props.module.title}
                            onChange={(e) => props.onUpdateModule(e.target.value, props.module.description, props.module.status, objectives)}
                            className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-sm font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-400 outline-none"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest">Summary</label>
                        <input 
                            value={props.module.description}
                            onChange={(e) => props.onUpdateModule(props.module.title, e.target.value, props.module.status, objectives)}
                            className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-sm font-medium text-slate-900 dark:text-white focus:ring-2 focus:ring-slate-400 outline-none"
                        />
                    </div>
                </div>
            </div>

            {/* 2. Workspace Toolbar */}
            <div className="px-6 lg:px-8 py-4 border-b border-slate-200/70 dark:border-white/5 flex gap-3 shrink-0 bg-slate-50 dark:bg-[#050B18]">
                <button 
                    onClick={() => setMode('objectives')}
                    className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 ${mode === 'objectives' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:bg-white dark:hover:bg-white/5'}`}
                >
                    <Icons.Target /> Learning Objectives
                    <span className={`ml-1 px-1.5 py-0.5 rounded text-[9px] ${objectives.length >= 5 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-rose-500/10 text-rose-600'}`}>{objectives.length}/10</span>
                </button>
                <button 
                    onClick={() => setMode('content')}
                    className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 ${mode === 'content' ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-sm ring-1 ring-black/5' : 'text-slate-500 hover:bg-white dark:hover:bg-white/5'}`}
                >
                    <Icons.List /> Resources
                </button>
                <button 
                    onClick={() => setMode('ai')}
                    className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 ${mode === 'ai' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:bg-white dark:hover:bg-white/5'}`}
                >
                    <Icons.MagicWand /> AI Generator
                </button>
            </div>

            {/* 3. Main Canvas */}
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                <AnimatePresence mode="wait">
                    {mode === 'objectives' && (
                         <motion.div 
                            key="objectives"
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                            className="max-w-3xl mx-auto space-y-6"
                         >
                             <div className="bg-blue-50 dark:bg-blue-900/10 p-4 rounded-xl border border-blue-100 dark:border-blue-900/30 flex gap-3">
                                 <Icons.Warning className="text-blue-600 shrink-0" />
                                 <div>
                                     <h4 className="text-sm font-bold text-blue-800 dark:text-blue-300">Strict Mastery Protocol</h4>
                                     <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                         You must define between 5 and 10 observable objectives. Mastery % is calculated strictly as: <br/> 
                                         <code>(Achieved Objectives / Total Objectives) * 100</code>.
                                     </p>
                                 </div>
                             </div>

                             <div className="space-y-3">
                                 {objectives.map((obj, i) => (
                                     <div key={obj.id} className="flex items-center gap-3 p-4 bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-white/5 rounded-2xl shadow-sm group">
                                         <div className="w-8 h-8 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center font-bold text-gray-500 text-xs">{i + 1}</div>
                                         <div className="flex-1">
                                             <p className="font-medium text-gray-900 dark:text-white text-sm">{obj.description}</p>
                                             <span className="text-[10px] text-gray-400 uppercase tracking-widest">{obj.bloomLevel}</span>
                                         </div>
                                         <button onClick={() => removeObjective(obj.id)} className="text-gray-300 hover:text-red-500 p-2"><Icons.Trash /></button>
                                     </div>
                                 ))}
                             </div>

                             {objectives.length < 10 && (
                                 <div className="bg-white dark:bg-[#1E293B] p-6 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
                                     <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Add Objective</h4>
                                     <div className="flex gap-3">
                                         <select 
                                             value={newObjBloom} 
                                             onChange={e => setNewObjBloom(e.target.value as BloomLevel)}
                                             className="bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-3 text-xs font-bold outline-none"
                                         >
                                             {Object.values(BloomLevel).map(l => <option key={l} value={l}>{l}</option>)}
                                         </select>
                                         <input 
                                             value={newObjDesc}
                                             onChange={e => setNewObjDesc(e.target.value)}
                                             className="flex-1 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm outline-none"
                                             placeholder="Student can..."
                                             onKeyDown={e => e.key === 'Enter' && validateAndAddObjective()}
                                         />
                                         <Button onClick={validateAndAddObjective} disabled={!newObjDesc}>Add</Button>
                                     </div>
                                     <p className="text-[10px] text-gray-400 mt-2 ml-1">* Must start with an action verb or 'Student can'.</p>
                                 </div>
                             )}
                         </motion.div>
                    )}

                    {mode === 'content' && (
                        <motion.div 
                            key="content"
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                            className="space-y-8"
                        >
                            <div className="space-y-3">
                                {moduleItems.length === 0 ? (
                                    <div className="text-center py-16 border border-dashed border-slate-200 dark:border-white/10 rounded-3xl bg-white dark:bg-[#0B1120]">
                                        <Icons.FileText className="text-4xl text-slate-300 mx-auto mb-3" />
                                        <p className="text-sm font-semibold text-slate-500">No content yet.</p>
                                        <p className="text-xs text-slate-400">Use the form below or AI tools to add items.</p>
                                    </div>
                                ) : (
                                    moduleItems.map((item, idx) => (
                                        <div key={item.id} className="group flex items-center justify-between p-4 bg-white dark:bg-[#0B1120] border border-slate-200/70 dark:border-white/5 rounded-2xl shadow-sm hover:shadow-md transition-all">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-500">
                                                    {item.type === 'video' ? <Icons.Play /> : item.type === 'quiz' ? <Icons.Exam /> : item.type === 'intuition_lab' ? <Icons.Sparkle /> : item.type === 'graphing_lab' ? <Icons.Graph /> : <Icons.FileText />}
                                                </div>
                                                <div>
                                                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm">{item.title}</h4>
                                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">{item.type}</p>
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => props.onDeleteItem(item.id)}
                                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                                            >
                                                <Icons.Trash />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Quick Add Form */}
                            <div className="bg-white dark:bg-[#0B1120] p-6 rounded-3xl border border-slate-200/70 dark:border-white/5 shadow-sm">
                                <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-[0.2em] mb-4">Add Manual Resource</h4>
                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                                    <div className="md:col-span-3">
                                        <select 
                                            value={props.newItemType}
                                            onChange={e => props.setNewItemType(e.target.value as any)}
                                            className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-semibold outline-none dark:text-white"
                                        >
                                            <option value="note">Note / Article</option>
                                            <option value="video">Video</option>
                                            <option value="file">File (PDF/Doc)</option>
                                            <option value="intuition_lab">Intuition Lab</option>
                                            <option value="graphing_lab">Graphing Lab</option>
                                        </select>
                                    </div>
                                    <div className="md:col-span-9">
                                        <input 
                                            value={props.newItemTitle}
                                            onChange={e => props.setNewItemTitle(e.target.value)}
                                            placeholder="Resource Title..."
                                            className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-semibold outline-none dark:text-white"
                                        />
                                    </div>
                                    <div className="md:col-span-12">
                                        {(props.newItemType === 'intuition_lab' || props.newItemType === 'graphing_lab') ? (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                                        Lab Preset
                                                    </label>
                                                    <input
                                                        value={props.labPreset}
                                                        onChange={e => props.setLabPreset(e.target.value)}
                                                        placeholder={props.newItemType === 'graphing_lab' ? "e.g. sin(x) * x" : "e.g. Trig Masterclass"}
                                                        className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-medium outline-none dark:text-white"
                                                    />
                                                    <p className="text-[10px] text-slate-400">
                                                        {props.newItemType === 'graphing_lab'
                                                            ? 'Optional. Preload a function for students to explore.'
                                                            : 'Optional. Use a known scene title or topic keyword.'}
                                                    </p>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                                        Link Objective
                                                    </label>
                                                    <select
                                                        value={props.labObjectiveId}
                                                        onChange={e => props.setLabObjectiveId(e.target.value)}
                                                        className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-semibold outline-none dark:text-white"
                                                    >
                                                        <option value="">No objective</option>
                                                        {(props.module.learningObjectives || []).map(obj => (
                                                            <option key={obj.id} value={obj.id}>
                                                                {obj.description}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <p className="text-[10px] text-slate-400">Maps reflections to mastery evidence.</p>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                                        Reflection Prompt
                                                    </label>
                                                    <input
                                                        value={props.labReflectionPrompt}
                                                        onChange={e => props.setLabReflectionPrompt(e.target.value)}
                                                        placeholder="e.g. What changed when you adjusted the curve?"
                                                        className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-medium outline-none dark:text-white"
                                                    />
                                                    <p className="text-[10px] text-slate-400">Students submit this after the lab.</p>
                                                </div>
                                                <div className="md:col-span-2">
                                                    <label className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                                                        Teacher Prompt
                                                    </label>
                                                    <textarea
                                                        value={props.newItemContent}
                                                        onChange={e => props.setNewItemContent(e.target.value)}
                                                        placeholder="Describe the goal for this simulation..."
                                                        rows={3}
                                                        className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-medium outline-none dark:text-white resize-none"
                                                    />
                                                </div>
                                            </div>
                                        ) : props.newItemType === 'file' ? (
                                            <div 
                                                onClick={() => manualFileInputRef.current?.click()}
                                                className="border border-dashed border-slate-200 dark:border-white/10 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 transition-colors relative"
                                            >
                                                <input 
                                                    ref={manualFileInputRef}
                                                    type="file" 
                                                    className="hidden"
                                                    onChange={handleManualResourceUpload}
                                                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt" 
                                                />
                                                {props.newItemContent && props.newItemContent.startsWith('http') ? (
                                                    <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
                                                        <Icons.CheckCircle className="text-xl" />
                                                        <span className="text-sm font-bold">File Attached</span>
                                                        <button 
                                                            onClick={(e) => { e.preventDefault(); e.stopPropagation(); props.setNewItemContent(''); }}
                                                            className="text-xs underline ml-2 text-red-500 hover:text-red-600"
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                ) : isUploading ? (
                                                    <div className="flex items-center gap-2 text-slate-600">
                                                        <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                                                        <span className="text-xs font-bold">Uploading...</span>
                                                    </div>
                                                ) : (
                                                    <>
                                                        <Icons.Upload className="text-2xl text-slate-400 mb-2" />
                                                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-300">Click to upload file</p>
                                                        <p className="text-[10px] text-slate-400">PDF, Word, PPT (Max 10MB)</p>
                                                    </>
                                                )}
                                            </div>
                                        ) : (
                                            <textarea 
                                                value={props.newItemContent}
                                                onChange={e => props.setNewItemContent(e.target.value)}
                                                placeholder={props.newItemType === 'video' ? "Paste YouTube URL..." : "Content / Description..."}
                                                rows={3}
                                                className="w-full bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 p-3 rounded-xl text-xs font-medium outline-none dark:text-white resize-none"
                                            />
                                        )}
                                    </div>
                                </div>
                                <div className="mt-4 flex justify-end">
                                    <Button onClick={props.onAddItem} size="sm" icon={<Icons.Plus />} disabled={isUploading}>Add Item</Button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {mode === 'ai' && (
                        <motion.div 
                            key="ai"
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                            className="grid grid-cols-1 gap-6"
                        >
                            {/* ... AI Visual & Lesson & Quiz Builders ... */}
                             <div className="bg-white dark:bg-[#1E293B] p-6 rounded-3xl border border-gray-200 dark:border-white/5 shadow-sm">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-pink-100 dark:bg-pink-900/30 text-pink-600 rounded-lg"><Icons.FileImage /></div>
                                    <div>
                                        <h4 className="font-bold text-gray-900 dark:text-white text-sm">Visual Knowledge Base</h4>
                                        <p className="text-[10px] text-gray-500">Upload diagrams or charts for the AI to reference.</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                                    {Object.entries(props.uploadedAssets).map(([label, src]) => (
                                        <div key={label} className="relative group aspect-square rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 bg-gray-50">
                                            <img src={src} alt={label} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center">
                                                <span className="text-white text-[10px] font-bold truncate w-full">{label}</span>
                                                <button onClick={() => removeAsset(label)} className="mt-2 text-red-400 hover:text-red-200"><Icons.Trash /></button>
                                            </div>
                                        </div>
                                    ))}
                                    
                                    <div className="relative flex flex-col items-center justify-center aspect-square rounded-xl border-2 border-dashed border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 transition-colors p-2 text-center group">
                                        {/* Clickable Area for Upload */}
                                        <div 
                                            className={`flex-1 flex flex-col items-center justify-center w-full cursor-pointer hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg transition-colors ${isUploading ? 'opacity-50' : ''}`}
                                            onClick={() => {
                                                if (newAssetLabel && !isUploading) {
                                                    assetFileInputRef.current?.click();
                                                } else if (!newAssetLabel) {
                                                    toast.error("Label Required", "Please name the asset first.");
                                                }
                                            }}
                                        >
                                            {isUploading ? (
                                                <div className="w-6 h-6 border-2 border-pink-500 border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <>
                                                    <Icons.Upload className="text-gray-400 group-hover:text-pink-500 mb-1" />
                                                    <span className="text-[9px] text-gray-400 group-hover:text-pink-500 font-bold uppercase tracking-wider">Add Image</span>
                                                </>
                                            )}
                                        </div>

                                        {/* Input Field - Separated from Click Handler */}
                                        <input 
                                            type="text" 
                                            value={newAssetLabel}
                                            onChange={(e) => setNewAssetLabel(e.target.value)}
                                            placeholder="Label (e.g. 'Cell')"
                                            className="mt-2 w-full bg-white dark:bg-black/20 border border-gray-200 dark:border-white/10 rounded px-1 py-1 text-[10px] outline-none text-center focus:border-pink-500 transition-colors dark:text-white"
                                            onClick={(e) => e.stopPropagation()} // Prevent bubbling just in case
                                        />
                                        
                                        {/* Hidden File Input */}
                                        <input 
                                            type="file" 
                                            ref={assetFileInputRef}
                                            accept="image/*" 
                                            className="hidden" 
                                            onChange={handleAssetUpload} 
                                            disabled={!newAssetLabel}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Lesson Generator - 2 Step Workflow */}
                            <div className="bg-gradient-to-br from-indigo-50 to-white dark:from-indigo-900/20 dark:to-[#1E293B] p-6 rounded-3xl border border-indigo-100 dark:border-indigo-500/20 shadow-md">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-indigo-600 rounded-lg text-white"><Icons.MagicWand /></div>
                                    <h4 className="font-bold text-indigo-900 dark:text-white">Lesson Architect</h4>
                                </div>

                                {/* Step 1: Input */}
                                {props.outlineStep === 'input' && (
                                    <div className="space-y-3 animate-in fade-in">
                                        <input 
                                            value={props.aiTopic}
                                            onChange={e => props.setAiTopic(e.target.value)}
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => e.stopPropagation()}
                                            placeholder="Topic (e.g. 'Quadratic Formula')"
                                            className="w-full bg-white dark:bg-black/20 border border-indigo-100 dark:border-white/10 p-3 rounded-xl text-xs font-bold outline-none relative z-20 text-slate-900 dark:text-white"
                                        />
                                        <textarea 
                                            value={props.aiGuidelines}
                                            onChange={e => props.setAiGuidelines(e.target.value)}
                                            onPointerDown={(e) => e.stopPropagation()}
                                            onKeyDown={(e) => e.stopPropagation()}
                                            placeholder="Specific guidelines (e.g. 'Focus on real-world examples')"
                                            rows={2}
                                            className="w-full bg-white dark:bg-black/20 border border-indigo-100 dark:border-white/10 p-3 rounded-xl text-xs font-medium outline-none resize-none relative z-20 text-slate-900 dark:text-white"
                                        />
                                        <Button 
                                            onClick={props.handleProposeOutline} 
                                            isLoading={props.isGenerating} 
                                            className="w-full relative z-20"
                                            variant="primary"
                                        >
                                            Propose Lesson Outline
                                        </Button>
                                    </div>
                                )}

                                {/* Step 2: Outline Review */}
                                {props.outlineStep === 'review' && props.lessonOutline && (
                                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4">
                                        <div className="flex justify-between items-center">
                                            <h5 className="text-xs font-black text-indigo-500 uppercase tracking-widest">Outline: {props.lessonOutline.topic}</h5>
                                            <button onClick={() => props.setOutlineStep('input')} className="text-[10px] font-bold text-gray-400 hover:text-indigo-500">Edit Topic</button>
                                        </div>
                                        
                                        <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                            {props.lessonOutline.sections.map((section, idx) => (
                                                <div key={idx} className="bg-white dark:bg-black/20 p-3 rounded-xl border border-indigo-50 dark:border-white/5 flex gap-3 group">
                                                    <div className="flex-1 space-y-1">
                                                        <input 
                                                            value={section.title}
                                                            onChange={(e) => props.updateOutlineSection(idx, 'title', e.target.value)}
                                                            className="w-full bg-transparent font-bold text-xs outline-none border-b border-transparent focus:border-indigo-200"
                                                        />
                                                        <input 
                                                            value={section.purpose}
                                                            onChange={(e) => props.updateOutlineSection(idx, 'purpose', e.target.value)}
                                                            className="w-full bg-transparent text-[10px] text-gray-500 outline-none"
                                                        />
                                                    </div>
                                                    <button onClick={() => props.removeOutlineSection(idx)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Icons.Trash /></button>
                                                </div>
                                            ))}
                                            <button onClick={props.addOutlineSection} className="w-full py-2 border border-dashed border-indigo-200 rounded-xl text-[10px] font-bold text-indigo-400 hover:bg-indigo-50">+ Add Section</button>
                                        </div>

                                        <div className="flex gap-2 pt-2">
                                            <Button 
                                                variant="outline" 
                                                size="sm" 
                                                className="flex-1"
                                                onClick={props.handleProposeOutline} // Regenerate
                                            >
                                                Regenerate
                                            </Button>
                                            <Button 
                                                variant="primary" 
                                                size="sm" 
                                                className="flex-[2]"
                                                onClick={props.handleGenerateContentFromOutline}
                                                isLoading={props.isGenerating}
                                            >
                                                Generate Full Content
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Quiz Generator */}
                            <div className="bg-gradient-to-br from-purple-50 to-white dark:from-purple-900/20 dark:to-[#1E293B] p-6 rounded-3xl border border-purple-100 dark:border-purple-500/20 shadow-md">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="p-2 bg-purple-600 rounded-lg text-white"><Icons.Exam /></div>
                                    <h4 className="font-bold text-purple-900 dark:text-white">Assessment Bot</h4>
                                </div>
                                <div className="space-y-3">
                                    <input 
                                        value={props.quizTopic}
                                        onChange={e => props.setQuizTopic(e.target.value)}
                                        onPointerDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => e.stopPropagation()}
                                        placeholder="Assessment Focus..."
                                        className="w-full bg-white dark:bg-black/20 border border-purple-100 dark:border-white/10 p-3 rounded-xl text-xs font-bold outline-none relative z-20 text-slate-900 dark:text-white"
                                    />
                                    <Button 
                                        onClick={props.onGenerateQuiz} 
                                        isLoading={props.isGeneratingQuiz} 
                                        className="w-full bg-purple-600 hover:bg-purple-700 border-none relative z-20"
                                    >
                                        Generate Quiz
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
