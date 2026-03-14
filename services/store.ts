
// This file re-exports domain-specific stores.
// Granular store usage is preferred to minimize unnecessary re-renders.

import { useAuthStore } from './stores/authStore';
import { useContentStore } from './stores/contentStore';
import { useStudentStore } from './stores/studentStore';
import { useUiStore } from './stores/uiStore';

// Re-export for ease of use
export { useAuthStore, useContentStore, useStudentStore, useUiStore };

// Fix: Add missing useStore hook used by many components to access combined application state.
export const useStore = () => {
    const auth = useAuthStore();
    const content = useContentStore();
    const student = useStudentStore();
    const ui = useUiStore();
    
    return {
        ...auth,
        ...content,
        ...student,
        ...ui,
        // Provide a version of getRelevantAnnouncements that is pre-bound to the store state
        getRelevantAnnouncements: (user: any) => getRelevantAnnouncements(user, ui.schoolAnnouncements, student.students)
    };
};

/**
 * Bridge method to filter announcements based on user context.
 * Useful for logic that spans multiple stores without coupling them.
 */
export const getRelevantAnnouncements = (user: any, announcements: any[], students: any[]) => {
    if (!user) return [];
    return announcements.filter((ann) => {
        const roleMatch = !ann.targetRoles || ann.targetRoles.length === 0 || ann.targetRoles.includes(user.role);
        let gradeMatch = true;
        if (ann.targetGrades && ann.targetGrades.length > 0) {
            if (user.role === 'STUDENT' || user.role === 'TEACHER') {
                gradeMatch = ann.targetGrades.includes(user.grade || '');
            } else if (user.role === 'PARENT') {
                const children = students.filter((s) => user.childrenIds?.includes(s.id));
                gradeMatch = children.some((child) => ann.targetGrades?.includes(child.grade));
            }
        }
        return roleMatch && gradeMatch;
    });
};
