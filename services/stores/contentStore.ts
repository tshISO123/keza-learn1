
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Course, Subject, Module, ModuleItem, Announcement, Enrollment, PastPaper } from '../../types';
import { MOCK_COURSES, MOCK_SUBJECTS } from '../../data/mockData';
import { DEMO_MODE } from '../../core/config';
import { api } from '../api';
import { toast } from '../toast';
import { getPlatformStorage } from '../../core/storage/adapter';
import { logger } from '../logger';
import { useSyncStore } from '../sync';

interface ContentState {
    courses: Course[];
    subjects: Subject[];
    classTopics: string[];
    pastPapers: PastPaper[]; 
    hydratedItems: Set<string>; 
    
    getCourseById: (id: string | null) => Course | undefined;
    getModuleById: (courseId: string, moduleId: string) => Module | undefined;

    hydrateModuleItem: (courseId: string, moduleId: string, itemId: string) => Promise<void>;
    
    addCourse: (course: Course) => Promise<void>;
    updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;
    deleteCourse: (id: string) => Promise<void>; 
    
    addModule: (courseId: string, module: Module) => Promise<void>;
    updateModule: (courseId: string, moduleId: string, updates: Partial<Module>) => Promise<void>;
    deleteModule: (courseId: string, moduleId: string) => Promise<void>;
    
    addModuleItem: (courseId: string, moduleId: string, item: ModuleItem) => Promise<void>;
    updateModuleItem: (courseId: string, moduleId: string, itemId: string, updates: Partial<ModuleItem>) => Promise<void>;
    deleteModuleItem: (courseId: string, moduleId: string, itemId: string) => Promise<void>;
    
    addAnnouncement: (courseId: string, ann: Announcement) => Promise<void>;
    deleteAnnouncement: (courseId: string, annId: string) => Promise<void>;
    
    addSubject: (subject: Subject) => void;
    updateClassTopics: (topics: string[]) => void;
    
    requestEnrollment: (courseId: string, studentId: string, studentName: string) => Promise<void>;
    approveEnrollment: (courseId: string, studentId: string) => Promise<void>;
    rejectEnrollment: (courseId: string, studentId: string) => Promise<void>;

    addPastPaper: (paper: PastPaper) => void;
    deletePastPaper: (id: string) => void;
    
    setCourses: (courses: Course[]) => void; // Added for Seeding
}

export const useContentStore = create(
    persist<ContentState>(
        (set, get) => ({
            courses: DEMO_MODE ? MOCK_COURSES : [],
            subjects: DEMO_MODE ? MOCK_SUBJECTS : [],
            classTopics: ['Algebraic Expressions', 'Exponents', 'Number Patterns', 'Equations and Inequalities'],
            pastPapers: [], // Start clean
            hydratedItems: new Set(),
            
            setCourses: (courses) => set({ courses }), // Implementation

            getCourseById: (id) => (get().courses || []).find(c => c.id === id),
            
            getModuleById: (courseId, moduleId) => {
                const course = (get().courses || []).find(c => c.id === courseId);
                if (!course) return undefined;
                return (course.modules || []).find(m => m.id === moduleId);
            },

            hydrateModuleItem: async (courseId, moduleId, itemId) => { 
                await new Promise(r => setTimeout(r, 500));
                set(state => ({ hydratedItems: new Set(state.hydratedItems).add(itemId) }));
            },

            addCourse: async (course) => { 
                set(state => ({ courses: [...(state.courses || []), course] })); 
                try { await api.courses.create(course); } catch(e) {}
            },
            
            updateCourse: async (id, updates) => { 
                set(state => ({ courses: state.courses.map(c => c.id === id ? { ...c, ...updates } : c) }));
                try { await api.courses.update(id, updates); } catch(e) {}
            },

            deleteCourse: async (id) => {
                set(state => ({ courses: state.courses.filter(c => c.id !== id) }));
            },

            addModule: async (courseId, module) => {
                const strictModule = { 
                    ...module, 
                    status: 'draft' as const, 
                    learningObjectives: [] 
                };

                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId ? { ...c, modules: [...(c.modules || []), strictModule] } : c
                    )
                }));
                try { await api.modules.create(courseId, strictModule); } catch(e) { console.error(e); }
            },

            updateModule: async (courseId, moduleId, updates) => {
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId 
                            ? { ...c, modules: (c.modules || []).map(m => m.id === moduleId ? { ...m, ...updates } : m) }
                            : c
                    )
                }));
                try { await api.modules.update(courseId, moduleId, updates); } catch(e) { console.error(e); }
            },

            deleteModule: async (courseId, moduleId) => {
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId ? { ...c, modules: (c.modules || []).filter(m => m.id !== moduleId) } : c
                    )
                }));

                try { 
                    await api.modules.delete(courseId, moduleId); 
                } catch(e) { 
                    useSyncStore.getState().addToQueue('MODULE_DELETE', { courseId, moduleId });
                }
            },

            addModuleItem: async (courseId, moduleId, item) => {
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId ? {
                            ...c,
                            modules: (c.modules || []).map(m => m.id === moduleId ? {
                                ...m,
                                items: [...(m.items || []), item]
                            } : m)
                        } : c
                    )
                }));
            },

            updateModuleItem: async (courseId, moduleId, itemId, updates) => {
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId ? {
                            ...c,
                            modules: (c.modules || []).map(m => m.id === moduleId ? {
                                ...m,
                                items: (m.items || []).map(i => i.id === itemId ? { ...i, ...updates } : i)
                            } : m)
                        } : c
                    )
                }));
            },

            deleteModuleItem: async (courseId, moduleId, itemId) => {
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId ? {
                            ...c,
                            modules: (c.modules || []).map(m => m.id === moduleId ? {
                                ...m,
                                items: (m.items || []).filter(i => i.id !== itemId)
                            } : m)
                        } : c
                    )
                }));
            },

            addAnnouncement: async (courseId, ann) => { 
                set(state => ({
                    courses: state.courses.map(c => c.id === courseId ? { ...c, announcements: [ann, ...(c.announcements || [])] } : c)
                }));
            },
            
            deleteAnnouncement: async (courseId, annId) => { 
                set(state => ({
                    courses: state.courses.map(c => c.id === courseId ? { ...c, announcements: (c.announcements || []).filter(a => a.id !== annId) } : c)
                }));
            },

            addSubject: (subject) => set(state => ({ subjects: [...(state.subjects || []), subject] })),
            updateClassTopics: (topics) => set({ classTopics: topics || [] }),
            
            requestEnrollment: async (courseId, studentId, studentName) => { 
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId 
                            ? {
                                ...c,
                                enrollments: [
                                    ...(c.enrollments || []),
                                    { studentId, studentName, status: 'pending', date: new Date().toISOString() }
                                ]
                            }
                            : c
                    )
                }));
            },
            
            approveEnrollment: async (courseId, studentId) => { 
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId 
                            ? {
                                ...c,
                                enrollments: (c.enrollments || []).map(e => 
                                    e.studentId === studentId 
                                        ? { ...e, status: 'approved' as const }
                                        : e
                                )
                            }
                            : c
                    )
                }));
                try { await api.courses.approveEnrollment(courseId, studentId); } catch(e) {}
            },
            
            rejectEnrollment: async (courseId, studentId) => { 
                set(state => ({
                    courses: state.courses.map(c => 
                        c.id === courseId 
                            ? {
                                ...c,
                                enrollments: (c.enrollments || []).filter(e => !(e.studentId === studentId && e.status === 'pending'))
                            }
                            : c
                    )
                }));
                try { await api.courses.rejectEnrollment(courseId, studentId); } catch(e) {}
            },

            addPastPaper: (paper) => set(state => ({ pastPapers: [paper, ...state.pastPapers] })),
            deletePastPaper: (id) => set(state => ({ pastPapers: state.pastPapers.filter(p => p.id !== id) })),
        }),
        {
            name: 'keza_content_v100_final', 
            storage: createJSONStorage(() => getPlatformStorage('large')),
            partialize: (state) => ({ 
                courses: state.courses,
                pastPapers: state.pastPapers 
            }) as any,
        }
    )
);
