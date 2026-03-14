
import React, { useState } from 'react';
import { useCourseBuilder } from '../../hooks/useCourseBuilder';
import { CourseSettings } from './builder/CourseSettings';
import { AnnouncementsEditor } from './builder/AnnouncementsEditor';
import { BuilderSidebar } from './builder/BuilderSidebar';
import { ModuleWorkbench } from './builder/ModuleWorkbench';
import { Icons } from '../common/Icons';
import { motion, AnimatePresence } from 'framer-motion';
import { EmptyState } from '../common/DesignSystem';

interface CourseBuilderProps {
    courseId: string;
    onBack: () => void;
    onCourseCreated?: (newId: string) => void;
}

export const CourseBuilder = ({ courseId, onBack, onCourseCreated }: CourseBuilderProps) => {
    const {
        currentCourse, classTopics,
        title, setTitle, subjectName, setSubjectName, grade, setGrade, imgUrl, setImgUrl, standard, setStandard, 
        handleUpdateSettings, 
        editingModuleId, setEditingModuleId, modTitle, setModTitle, modDesc, setModDesc, 
        handleCreateModule, handleUpdateModule, handleDeleteModule, handleEditModule, deleteModule,
        newItemType, setNewItemType, newItemTitle, setNewItemTitle, newItemContent, setNewItemContent,
        labPreset, setLabPreset, labReflectionPrompt, setLabReflectionPrompt, labObjectiveId, setLabObjectiveId,
        
        // AI & Outline Props
        aiTopic, setAiTopic, aiGuidelines, setAiGuidelines, isGenerating,
        assetPlan, setAssetPlan, uploadedAssets, setUploadedAssets, handleGenerateAssetPlan,
        lessonOutline, setLessonOutline, outlineStep, setOutlineStep, handleProposeOutline, handleGenerateContentFromOutline,
        updateOutlineSection, removeOutlineSection, addOutlineSection,
        
        quizTopic, setQuizTopic, isGeneratingQuiz,
        handleAddResource, handleGenerateAiQuiz, 
        deleteResource, 
        updateResource,
        annTitle, setAnnTitle, annContent, setAnnContent, handlePostAnnouncement, deleteAnnouncement
    } = useCourseBuilder(courseId, onCourseCreated);

    // If editingModuleId is null, we are editing Course Settings.
    // If not null, we are editing that Module.

    const handleSelectModule = (id: string | null) => {
        setEditingModuleId(id);
        if (id) {
            const mod = currentCourse?.modules.find(m => m.id === id);
            if (mod) {
                setModTitle(mod.title);
                setModDesc(mod.description);
            }
        }
    };

    return (
        <div className="h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#020617] flex flex-col overflow-hidden border-t border-gray-200 dark:border-white/5">
            {/* HEADER BAR WITH BACK & SAVE BUTTONS */}
            <div className="flex-shrink-0 bg-white dark:bg-[#0B1120] border-b border-gray-200 dark:border-white/5 px-6 py-4 flex items-center justify-between z-30">
                <div className="flex items-center gap-4">
                    <button 
                        onClick={onBack}
                        className="p-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
                        title="Back to Dashboard"
                    >
                        <Icons.ArrowLeft className="text-xl" />
                    </button>
                    <div className="h-8 w-px bg-gray-200 dark:bg-white/10 mx-2"></div>
                    <div>
                        <h2 className="text-lg font-black text-gray-900 dark:text-white leading-tight">{currentCourse?.title || title || "Untitled Stream"}</h2>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Grade {currentCourse?.grade || grade} • {currentCourse?.subject || subjectName}</p>
                    </div>
                </div>
                
                {/* Manual Save Button */}
                <button 
                    onClick={handleUpdateSettings}
                    className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-sm uppercase tracking-wide shadow-lg hover:bg-indigo-700 transition-all active:scale-95"
                >
                    <Icons.FloppyDisk className="text-lg" /> {courseId === 'new' ? 'Create Stream' : 'Save Changes'}
                </button>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 flex overflow-hidden">
                {/* 1. LEFT SIDEBAR (Navigation) */}
                <div className="w-[280px] shrink-0 hidden md:block h-full">
                    <BuilderSidebar 
                        courseTitle={currentCourse?.title || title || "New Course"}
                        modules={currentCourse?.modules || []}
                        activeModuleId={editingModuleId}
                        onSelectModule={handleSelectModule}
                        onAddModule={handleCreateModule}
                    />
                </div>

                {/* 2. CENTER WORKBENCH (Main Area) */}
                <div className="flex-1 h-full overflow-hidden relative">
                <AnimatePresence mode="wait">
                    {editingModuleId ? (
                        <motion.div 
                            key="module-view"
                            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                            className="h-full w-full"
                        >
                            {(() => {
                                const activeModule = currentCourse?.modules.find(m => m.id === editingModuleId);
                                if (!activeModule) return <div className="p-8 text-center text-gray-400">Module not found. Please select or create one.</div>;
                                
                                return (
                                    <ModuleWorkbench 
                                        module={activeModule}
                                        courseGrade={currentCourse?.grade || '10'}
                                        onUpdateModule={handleUpdateModule}
                                        onDeleteModule={() => handleDeleteModule(editingModuleId)}
                                        
                                        onAddItem={handleAddResource}
                                        onDeleteItem={(itemId) => deleteResource(courseId, editingModuleId, itemId)}
                                        
                                        newItemType={newItemType} setNewItemType={setNewItemType}
                                        newItemTitle={newItemTitle} setNewItemTitle={setNewItemTitle}
                                        newItemContent={newItemContent} setNewItemContent={setNewItemContent}
                                        labPreset={labPreset} setLabPreset={setLabPreset}
                                        labReflectionPrompt={labReflectionPrompt} setLabReflectionPrompt={setLabReflectionPrompt}
                                        labObjectiveId={labObjectiveId} setLabObjectiveId={setLabObjectiveId}
                                        
                                        aiTopic={aiTopic} setAiTopic={setAiTopic}
                                        aiGuidelines={aiGuidelines} setAiGuidelines={setAiGuidelines}
                                        isGenerating={isGenerating}
                                        
                                        // Outline / HITL Props
                                        lessonOutline={lessonOutline}
                                        outlineStep={outlineStep}
                                        setOutlineStep={setOutlineStep}
                                        handleProposeOutline={handleProposeOutline}
                                        handleGenerateContentFromOutline={handleGenerateContentFromOutline}
                                        updateOutlineSection={updateOutlineSection}
                                        removeOutlineSection={removeOutlineSection}
                                        addOutlineSection={addOutlineSection}
                                        
                                        quizTopic={quizTopic} setQuizTopic={setQuizTopic}
                                        isGeneratingQuiz={isGeneratingQuiz}
                                        onGenerateQuiz={handleGenerateAiQuiz}

                                        uploadedAssets={uploadedAssets}
                                        setUploadedAssets={setUploadedAssets}
                                    />
                                );
                            })()}
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="course-view"
                            initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                            className="h-full w-full overflow-y-auto p-8 custom-scrollbar space-y-8"
                        >
                            <div className="max-w-4xl mx-auto space-y-8">
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="p-3 bg-indigo-600 rounded-xl text-white shadow-lg">
                                        <Icons.Settings className="text-2xl" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-display font-black text-gray-900 dark:text-white">Course Configuration</h1>
                                        <p className="text-sm text-gray-500">Manage high-level metadata and class communications.</p>
                                    </div>
                                </div>

                                <CourseSettings 
                                    title={title} setTitle={setTitle}
                                    subjectName={subjectName} setSubjectName={setSubjectName}
                                    grade={grade} setGrade={setGrade}
                                    imgUrl={imgUrl} setImgUrl={setImgUrl}
                                    standard={standard} setStandard={setStandard}
                                    onSave={handleUpdateSettings}
                                />

                                {courseId !== 'new' && (
                                    <AnnouncementsEditor 
                                        annTitle={annTitle} setAnnTitle={setAnnTitle}
                                        annContent={annContent} setAnnContent={setAnnContent}
                                        onPost={handlePostAnnouncement}
                                        announcements={currentCourse?.announcements || []}
                                        onDelete={(id) => deleteAnnouncement(courseId, id)}
                                    />
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>
            </div>
        </div>
    );
};
