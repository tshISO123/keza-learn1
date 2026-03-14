
import React from 'react';
import { UserRole, User, Student, Course } from '../types';

export interface FeatureStores {
    auth: { currentUser: User | null };
    student: { students: Student[] };
    content: { courses: Course[] };
    ui: {
        navigateTo: (view: string, courseId?: string | null, studentId?: string | null, intuitionTopic?: string | null) => void;
        activeCourseId: string | null;
        activeIntuitionTopic: string | null;
    };
}

export interface Feature {
    id: string; // Corresponds to activeView ID
    path?: string; // Optional URL path for future routing
    component: React.ComponentType<any>;
    roles: UserRole[]; // RBAC
    // Maps global store state to component specific props
    propsMapper?: (stores: FeatureStores) => Record<string, unknown>;
}
