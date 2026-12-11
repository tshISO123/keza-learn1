
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Announcement, SchoolEvent, UiTrigger, Module, Course } from '../../types';
import { MOCK_EVENTS } from '../../data/mockData';
import { DEMO_MODE } from '../../core/config';
import { api } from '../api';

export type AppView =
    | 'dashboard'
    | 'course_view'
    | 'tutor_session'
    | 'admin_ingestor'
    | 'intuition_lab'
    | 'graphing_lab'
    | 'study_group'
    | 'staff'
    | 'analytics'
    | 'home';

const VALID_VIEWS: AppView[] = [
    'dashboard',
    'course_view',
    'tutor_session',
    'admin_ingestor',
    'intuition_lab',
    'graphing_lab',
    'study_group',
    'staff',
    'analytics',
    'home'
];

interface UiState {
    isOffline: boolean;
    theme: 'light' | 'dark' | 'system';
    liteMode: boolean;
    hasSeenOnboarding: boolean; 
    uiTrigger: UiTrigger | null;
    
    activeView: AppView;
    activeCourseId: string | null;
    activeStudentId: string | null;
    activeIntuitionTopic: string | null;
    
    activePreview: { module: Module; course: Course; initialItemId?: string } | null;
    
    schoolAnnouncements: Announcement[];
    schoolEvents: SchoolEvent[];

    setOffline: (status: boolean) => void;
    setTheme: (theme: 'light' | 'dark' | 'system') => void;
    toggleLiteMode: () => void;
    completeOnboarding: () => void; 
    setUiTrigger: (trigger: UiTrigger | null) => void;
    
    navigateTo: (view: AppView, courseId?: string | null, studentId?: string | null, intuitionTopic?: string | null) => void;
    setPreview: (data: { module: Module; course: Course; initialItemId?: string } | null) => void;
    
    addSchoolAnnouncement: (ann: Announcement) => Promise<void>;
    deleteSchoolAnnouncement: (id: string) => Promise<void>;
    addSchoolEvent: (event: SchoolEvent) => Promise<void>;
    deleteSchoolEvent: (id: string) => Promise<void>;
}

export const useUiStore = create(
    persist<UiState>(
        (set) => ({
            isOffline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
            theme: 'light',
            liteMode: false,
            hasSeenOnboarding: false,
            uiTrigger: null,
            
            activeView: 'dashboard',
            activeCourseId: null,
            activeStudentId: null,
            activeIntuitionTopic: null,
            activePreview: null,

            schoolAnnouncements: [],
            schoolEvents: DEMO_MODE ? MOCK_EVENTS : [],

            setOffline: (status) => set({ isOffline: status }),
            setTheme: (theme) => set({ theme }),
            toggleLiteMode: () => set((state) => ({ liteMode: !state.liteMode })),
            completeOnboarding: () => set({ hasSeenOnboarding: true }),
            setUiTrigger: (trigger) => set({ uiTrigger: trigger }),

            navigateTo: (view, courseId = null, studentId = null, intuitionTopic = null) => set({ 
                activeView: VALID_VIEWS.includes(view) ? view : 'dashboard', 
                activeCourseId: courseId, 
                activeStudentId: studentId,
                activeIntuitionTopic: intuitionTopic,
                activePreview: null 
            }),

            setPreview: (activePreview) => set({ activePreview }),

            addSchoolAnnouncement: async (ann) => {
                set(state => ({ schoolAnnouncements: [ann, ...state.schoolAnnouncements] }));
                try { await api.school.createAnnouncement(ann); } catch(e) {}
            },

            deleteSchoolAnnouncement: async (id) => {
                set(state => ({ schoolAnnouncements: state.schoolAnnouncements.filter(a => a.id !== id) }));
                try { await api.school.deleteAnnouncement(id); } catch(e) {}
            },

            addSchoolEvent: async (event) => {
                set(state => ({ schoolEvents: [...state.schoolEvents, event].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()) }));
                try { await api.school.createEvent(event); } catch(e) {}
            },

            deleteSchoolEvent: async (id) => {
                set(state => ({ schoolEvents: state.schoolEvents.filter(e => e.id !== id) }));
                try { await api.school.deleteEvent(id); } catch(e) {}
            },
        }),
        {
            name: 'keza_ui_v100_final',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ 
                theme: state.theme, 
                liteMode: state.liteMode, 
                hasSeenOnboarding: state.hasSeenOnboarding 
            }) as any,
        }
    )
);

if (typeof window !== 'undefined') {
    window.addEventListener('online', () => useUiStore.getState().setOffline(false));
    window.addEventListener('offline', () => useUiStore.getState().setOffline(true));
}
