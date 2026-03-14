
import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '../services/store';
import { geminiService } from '../services/gemini';
import { Module, ModuleItem, Announcement, CurriculumStandard, Course } from '../types';
import { SUBJECT_REGISTRY } from '../registry/index';
import { z } from 'zod';
import { toast } from '../services/toast';

// INPUT VALIDATION SCHEMAS
const ModuleSchema = z.object({
    title: z.string().min(3, "Title must be at least 3 characters").max(60, "Title too long"),
    description: z.string().max(300, "Description must be concise")
});

const CourseSettingsSchema = z.object({
    title: z.string().min(5, "Course title must be descriptive").max(100),
    subject: z.string(),
    grade: z.string()
});

export const useCourseBuilder = (courseId: string, onCourseCreated?: (id: string) => void) => {
    const store = useStore();
    const { 
        addModule, updateModule, deleteModule, 
        addAnnouncement, deleteAnnouncement, 
        addModuleItem, updateModuleItem, deleteModuleItem, 
        currentUser, courses, updateCourse, addCourse, classTopics 
    } = store;
    
    // If courseId is 'new', we are in draft mode and no course exists in store yet.
    const isNew = courseId === 'new';
    const currentCourse = isNew ? undefined : courses.find(c => c.id === courseId);

    // Settings State - Default for new, sync for existing
    const [title, setTitle] = useState(currentCourse?.title || '');
    const [subjectName, setSubjectName] = useState(currentCourse?.subject || 'Mathematics');
    const [grade, setGrade] = useState(currentCourse?.grade || '10');
    const [imgUrl, setImgUrl] = useState(currentCourse?.imageUrl || 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop');
    const [standard, setStandard] = useState<CurriculumStandard>(currentCourse?.curriculumStandard || 'CAPS');

    useEffect(() => {
        if (currentCourse) {
            setTitle(currentCourse.title);
            setSubjectName(currentCourse.subject);
            setGrade(currentCourse.grade);
            setImgUrl(currentCourse.imageUrl);
            setStandard(currentCourse.curriculumStandard || 'CAPS');
        }
    }, [currentCourse]);

    // Manual Force Save (or Create if new)
    const handleUpdateSettings = () => {
        const validation = CourseSettingsSchema.safeParse({ title, subject: subjectName, grade });
        if (!validation.success) {
            toast.error("Invalid Input", validation.error.issues[0].message);
            return;
        }

        if (isNew) {
            // CREATE NEW COURSE
            const newId = `c-${Date.now()}`;
            const newCourse: Course = {
                id: newId,
                title,
                subject: subjectName,
                grade,
                teacherName: currentUser?.name || 'Teacher',
                imageUrl: imgUrl,
                curriculumStandard: standard,
                modules: [],
                announcements: [],
                enrollments: []
            };
            addCourse(newCourse);
            toast.success("Created", "New stream created successfully.");
            
            // Notify parent to switch ID
            if (onCourseCreated) {
                onCourseCreated(newId);
            }
        } else {
            // UPDATE EXISTING
            updateCourse(courseId, { 
                title, 
                subject: subjectName, 
                grade, 
                imageUrl: imgUrl, 
                curriculumStandard: standard 
            });
            toast.success("Saved", "Stream configuration updated.");
        }
    };

    const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
    const [modTitle, setModTitle] = useState('');
    const [modDesc, setModDesc] = useState('');

    // --- MODULE MANAGEMENT ---

    const handleCreateModule = () => {
        if (isNew) {
            toast.warning("Save First", "Please save the course before adding modules.");
            return;
        }

        const newId = `mod-${Date.now()}`;
        const newMod: Module = {
            id: newId,
            title: "Untitled Module",
            description: "Add a summary...",
            completedCount: 0,
            totalCount: 0,
            imageUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=60',
            items: []
        };
        addModule(courseId, newMod);
        setEditingModuleId(newId);
        setModTitle(newMod.title);
        setModDesc(newMod.description);
        toast.success("Module Created", "You can now add content.");
    };

    const handleUpdateModule = (title: string, description: string) => {
        setModTitle(title);
        setModDesc(description);
        if (editingModuleId && !isNew) {
            updateModule(courseId, editingModuleId, { title, description });
        }
    };

    const handleDeleteModule = (moduleId: string) => {
        if (isNew) return;
        if (confirm("Are you sure you want to delete this module? All content will be lost.")) {
            deleteModule(courseId, moduleId);
            if (editingModuleId === moduleId) {
                setEditingModuleId(null);
                setModTitle('');
                setModDesc('');
            }
            toast.success("Module Deleted");
        }
    };

    const handleEditModule = (mod: Module) => {
        if (editingModuleId === mod.id) {
            setEditingModuleId(null);
            setModTitle('');
            setModDesc('');
        } else {
            setEditingModuleId(mod.id);
            setModTitle(mod.title);
            setModDesc(mod.description);
        }
    };

    // --- CONTENT MANAGEMENT ---

    const [newItemType, setNewItemType] = useState<ModuleItem['type']>('file');
    const [newItemTitle, setNewItemTitle] = useState('');
    const [newItemContent, setNewItemContent] = useState('');
    
    // AI State
    const [aiTopic, setAiTopic] = useState('');
    const [aiGuidelines, setAiGuidelines] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [quizTopic, setQuizTopic] = useState('');
    const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
    const [assetPlan, setAssetPlan] = useState<any | null>(null);
    const [uploadedAssets, setUploadedAssets] = useState<Record<string, string>>({});

    // New: Outline State for HITL
    const [lessonOutline, setLessonOutline] = useState<{ topic: string, sections: any[] } | null>(null);
    const [outlineStep, setOutlineStep] = useState<'input' | 'review'>('input');

    const handleAddResource = () => {
        if (!editingModuleId || !newItemTitle || isNew) return;
        addModuleItem(courseId, editingModuleId, { id: `item-${Date.now()}`, title: newItemTitle, type: newItemType, content: newItemContent });
        setNewItemTitle(''); setNewItemContent('');
        toast.success("Added", "Resource node attached.");
    };

    const handleGenerateAssetPlan = async () => {
        if (isNew) return;
        if (!editingModuleId || !aiTopic) {
            toast.warning("Incomplete", "Provide a focus topic first.");
            return;
        }
        setIsGenerating(true);
        const plan = await geminiService.generateLessonAssetPlan(aiTopic, grade, aiGuidelines);
        setAssetPlan(plan);
        setIsGenerating(false);
    };

    // Step 1: Generate Outline
    const handleProposeOutline = async () => {
        if (isNew) return;
        if (!editingModuleId || !aiTopic) return;
        setIsGenerating(true);
        const outline = await geminiService.generateLessonOutline(aiTopic, grade, aiGuidelines);
        if (outline) {
            setLessonOutline(outline);
            setOutlineStep('review');
        } else {
            toast.error("Error", "Failed to generate outline.");
        }
        setIsGenerating(false);
    };

    // Step 2: Generate Final Content from Approved Outline
    const handleGenerateContentFromOutline = async () => {
        if (isNew) return;
        if (!editingModuleId || !lessonOutline) return;
        setIsGenerating(true);
        
        const lessonData = await geminiService.generateComprehensiveLesson(lessonOutline.topic, aiGuidelines, grade, uploadedAssets, lessonOutline);
        
        if (lessonData) {
            if (aiGuidelines) lessonData.teacherNote = aiGuidelines;
            addModuleItem(courseId, editingModuleId, { id: `item-ai-${Date.now()}`, title: lessonData.title || lessonOutline.topic, type: 'ai_lesson', content: JSON.stringify(lessonData) });
            // Reset Flow
            setAiTopic(''); setAiGuidelines(''); setAssetPlan(null); setUploadedAssets({});
            setLessonOutline(null);
            setOutlineStep('input');
            toast.success("Success", "Interactive lesson created.");
        } else {
            toast.error("Generation Failed", "Could not generate lesson content. Please try again.");
        }
        setIsGenerating(false);
    };

    const updateOutlineSection = (index: number, field: string, value: string) => {
        if (!lessonOutline) return;
        const newSections = [...lessonOutline.sections];
        newSections[index] = { ...newSections[index], [field]: value };
        setLessonOutline({ ...lessonOutline, sections: newSections });
    };

    const removeOutlineSection = (index: number) => {
        if (!lessonOutline) return;
        const newSections = lessonOutline.sections.filter((_, i) => i !== index);
        setLessonOutline({ ...lessonOutline, sections: newSections });
    };

    const addOutlineSection = () => {
        if (!lessonOutline) return;
        setLessonOutline({
            ...lessonOutline,
            sections: [...lessonOutline.sections, { title: "New Section", purpose: "Drafting...", visualIdea: "None" }]
        });
    };

    const handleGenerateAiQuiz = async () => {
        if (isNew) return;
        if (!editingModuleId || !quizTopic) return;
        setIsGeneratingQuiz(true);
        try {
             const questions = await geminiService.generateQuiz(quizTopic, grade);
             if (questions?.length) {
                 addModuleItem(courseId, editingModuleId, { id: `item-quiz-${Date.now()}`, title: `Quiz: ${quizTopic}`, type: 'quiz', content: 'AI Generated', quizData: questions });
                 setQuizTopic('');
                 toast.success("Quiz Generated", "Questions added to module.");
             }
        } catch (error) {
            toast.error("Error", "Quiz generation failed.");
        }
        setIsGeneratingQuiz(false);
    };

    const [annTitle, setAnnTitle] = useState('');
    const [annContent, setAnnContent] = useState('');
    const handlePostAnnouncement = () => {
        if (isNew) return;
        if(!annTitle) return;
        addAnnouncement(courseId, { id: `ann-${Date.now()}`, title: annTitle, content: annContent, author: currentUser?.name || 'Teacher', date: new Date().toLocaleString() });
        setAnnTitle(''); setAnnContent('');
        toast.success("Posted", "Announcement sent to students.");
    };

    return {
        currentCourse, classTopics,
        title, setTitle, subjectName, setSubjectName, grade, setGrade, imgUrl, setImgUrl, standard, setStandard, 
        handleUpdateSettings, 
        editingModuleId, setEditingModuleId, modTitle, setModTitle, modDesc, setModDesc, 
        handleCreateModule, handleUpdateModule, handleDeleteModule, handleEditModule, deleteModule,
        newItemType, setNewItemType, newItemTitle, setNewItemTitle, newItemContent, setNewItemContent,
        aiTopic, setAiTopic, aiGuidelines, setAiGuidelines, isGenerating,
        assetPlan, setAssetPlan, uploadedAssets, setUploadedAssets, handleGenerateAssetPlan,
        quizTopic, setQuizTopic, isGeneratingQuiz,
        handleAddResource, 
        // HITL Workflow Handlers
        handleProposeOutline, handleGenerateContentFromOutline,
        lessonOutline, setLessonOutline, outlineStep, setOutlineStep,
        updateOutlineSection, removeOutlineSection, addOutlineSection,
        handleGenerateAiQuiz, 
        deleteResource: deleteModuleItem, 
        updateResource: updateModuleItem,
        annTitle, setAnnTitle, annContent, setAnnContent, handlePostAnnouncement, deleteAnnouncement
    };
};
