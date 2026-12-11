
import { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from '../services/store';
import { Module, ModuleItem, Announcement, CurriculumStandard, Course, LearningObjective } from '../types';
import { SUBJECT_REGISTRY } from '../registry/index';
import { z } from 'zod';
import { toast } from '../services/toast';
import { api } from '../services/api';

const loadGeminiService = async () => {
    const mod = await import('../services/gemini');
    return mod.geminiService;
};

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
    const [standard, setStandard] = useState<CurriculumStandard>((currentCourse?.curriculumStandard as CurriculumStandard) || 'CAPS');

    useEffect(() => {
        if (currentCourse) {
            setTitle(currentCourse.title);
            setSubjectName(currentCourse.subject);
            setGrade(currentCourse.grade);
            setImgUrl(currentCourse.imageUrl);
            setStandard((currentCourse.curriculumStandard as CurriculumStandard) || 'CAPS');
        }
    }, [currentCourse]);

    // Manual Force Save (or Create if new)
    const handleUpdateSettings = () => {
        const validation = CourseSettingsSchema.safeParse({ title, subject: subjectName, grade });
        if (validation.success === false) {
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
            status: 'draft',
            completedCount: 0,
            totalCount: 0,
            imageUrl: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800&auto=format&fit=crop&q=60',
            items: [],
            learningObjectives: []
        };
        addModule(courseId, newMod);
        setEditingModuleId(newId);
        setModTitle(newMod.title);
        setModDesc(newMod.description);
        toast.success("Module Created", "You can now add content.");
    };

    const handleUpdateModule = (title: string, description: string, status?: 'draft'|'published', objectives?: LearningObjective[]) => {
        setModTitle(title);
        setModDesc(description);
        if (editingModuleId && !isNew) {
            updateModule(courseId, editingModuleId, { 
                title, 
                description,
                status,
                learningObjectives: objectives 
            });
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
    const [labPreset, setLabPreset] = useState('');
    const [labReflectionPrompt, setLabReflectionPrompt] = useState('');
    const [labObjectiveId, setLabObjectiveId] = useState('');
    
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

    const getEditingModuleObjectives = () => {
        if (!editingModuleId || !currentCourse?.modules) return [] as LearningObjective[];
        const mod = currentCourse.modules.find(m => m.id === editingModuleId);
        return mod?.learningObjectives || [];
    };

    const requireObjectivesForAi = (actionLabel: string) => {
        const objectives = getEditingModuleObjectives();
        if (objectives.length < 5) {
            toast.error("Objectives Required", `${actionLabel} needs at least 5 learning objectives to guide the AI.`);
            return false;
        }
        return true;
    };

    const buildObjectiveGuidelines = () => {
        const objectives = getEditingModuleObjectives();
        if (objectives.length === 0) return '';
        const list = objectives.map(o => `- ${o.description}`).join('\n');
        return `Teacher Learning Objectives (Blueprint):\n${list}\n\nFollow these objectives closely. Do not introduce content beyond them unless the teacher asks.`;
    };

    const handleAddResource = () => {
        if (!editingModuleId || !newItemTitle || isNew) return;

        if (newItemType === 'intuition_lab' || newItemType === 'graphing_lab') {
            const labConfig = {
                prompt: newItemContent.trim() || undefined,
                preset: labPreset.trim() || undefined,
                reflectionPrompt: labReflectionPrompt.trim() || undefined,
                objectiveId: labObjectiveId.trim() || undefined
            };
            addModuleItem(courseId, editingModuleId, {
                id: `item-${Date.now()}`,
                title: newItemTitle,
                type: newItemType,
                content: JSON.stringify(labConfig)
            });
        } else {
            addModuleItem(courseId, editingModuleId, { id: `item-${Date.now()}`, title: newItemTitle, type: newItemType, content: newItemContent });
        }

        setNewItemTitle('');
        setNewItemContent('');
        setLabPreset('');
        setLabReflectionPrompt('');
        setLabObjectiveId('');
        toast.success("Added", "Resource node attached.");
    };

    const handleGenerateAssetPlan = async () => {
        if (isNew) return;
        if (!editingModuleId || !aiTopic) {
            toast.warning("Incomplete", "Provide a focus topic first.");
            return;
        }
        if (!requireObjectivesForAi("Asset planning")) return;
        setIsGenerating(true);
        try {
            const geminiService = await loadGeminiService();
            const objectiveGuidelines = buildObjectiveGuidelines();
            const mergedGuidelines = [aiGuidelines, objectiveGuidelines].filter(Boolean).join('\n\n');
            const plan = await geminiService.generateLessonAssetPlan(aiTopic, grade, mergedGuidelines);
            setAssetPlan(plan);
        } catch (error) {
            toast.error("Generation Failed", "Unable to reach the AI service.");
        }
        setIsGenerating(false);
    };

    // Step 1: Generate Outline
    const handleProposeOutline = async () => {
        if (isNew) return;
        if (!editingModuleId || !aiTopic) return;
        if (!requireObjectivesForAi("Outline generation")) return;
        setIsGenerating(true);
        try {
            const geminiService = await loadGeminiService();
            const objectiveGuidelines = buildObjectiveGuidelines();
            const mergedGuidelines = [aiGuidelines, objectiveGuidelines].filter(Boolean).join('\n\n');
            const outline = await geminiService.generateLessonOutline(aiTopic, grade, mergedGuidelines);
            if (outline) {
                setLessonOutline(outline as any);
                setOutlineStep('review');
            } else {
                toast.error("Error", "Failed to generate outline.");
            }
        } catch (error) {
            toast.error("Generation Failed", "Unable to reach the AI service.");
        }
        setIsGenerating(false);
    };

    // Step 2: Generate Final Content from Approved Outline
    const handleGenerateContentFromOutline = async () => {
        if (isNew) return;
        if (!editingModuleId || !lessonOutline) return;
        if (!requireObjectivesForAi("Lesson generation")) return;
        setIsGenerating(true);
        try {
            const geminiService = await loadGeminiService();
            const objectiveGuidelines = buildObjectiveGuidelines();
            const mergedGuidelines = [aiGuidelines, objectiveGuidelines].filter(Boolean).join('\n\n');
            const lessonData = await geminiService.generateComprehensiveLesson(lessonOutline.topic, mergedGuidelines, grade, uploadedAssets, lessonOutline) as any;
            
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
        } catch (error) {
            toast.error("Generation Failed", "Unable to reach the AI service.");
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

    // UPDATED: Audit Logic to use API instead of ad-hoc JSON
    const handleGenerateAiQuiz = async () => {
        if (isNew) return;
        if (!editingModuleId || !quizTopic) return;
        if (!requireObjectivesForAi("Quiz generation")) return;
        setIsGeneratingQuiz(true);
        try {
             const objectiveDescriptions = getEditingModuleObjectives().map(o => o.description);
             // 1. Generate via Central API (Creates formal Quiz Record)
             const newQuiz = await api.quizzes.generate({
                 courseId,
                 topic: quizTopic,
                 grade,
                 difficulty: 'Medium',
                 numQuestions: 5,
                 title: `Topic Quiz: ${quizTopic}`,
                 objectives: objectiveDescriptions
             });
             
             // 2. Publish it immediately (since it's a module insert)
             // Or keep as draft, but for seamless flow, we usually want it ready.
             // Let's keep it draft so teacher can review, but link it.
             
             if (newQuiz && newQuiz.id) {
                 addModuleItem(courseId, editingModuleId, { 
                     id: `item-quiz-${Date.now()}`, 
                     title: newQuiz.title, 
                     type: 'quiz', 
                     content: 'Formal Assessment',
                     linkedQuizId: newQuiz.id, // Critical Link
                     quizData: newQuiz.questions // Snapshot for offline/cache fallback
                 });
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
        labPreset, setLabPreset, labReflectionPrompt, setLabReflectionPrompt, labObjectiveId, setLabObjectiveId,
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
