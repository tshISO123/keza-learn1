
import React, { useEffect } from 'react';
import { useAuthStore, useStudentStore, useContentStore, useUiStore } from '../services/store';
import { resolveFeature } from '../registry/index';

export const AppRouter = () => {
    const auth = useAuthStore();
    const student = useStudentStore();
    const content = useContentStore();
    const ui = useUiStore();
    
    const { currentUser } = auth;
    const { activeView, navigateTo } = ui;

    if (!currentUser) return null;

    const feature = resolveFeature(currentUser.role, activeView);

    if (!feature) {
         return (
            <div className="h-full flex items-center justify-center text-gray-500">
                View not found. <button onClick={() => navigateTo('dashboard')} className="text-indigo-600 underline ml-2">Go Home</button>
            </div>
        );
    }

    const Component = feature.component;
    // Map stores to props if the feature requires it
    const props = feature.propsMapper ? feature.propsMapper({ auth, student, content, ui }) : {};

    const missingCourseView = feature.id === 'course_view' && !(props as { course?: unknown }).course;

    useEffect(() => {
        if (missingCourseView) {
            navigateTo('dashboard');
        }
    }, [missingCourseView, navigateTo]);

    if (missingCourseView) {
        return (
            <div className="h-full flex items-center justify-center text-gray-500">
                Redirecting to dashboard...
            </div>
        );
    }

    return <Component {...props} />;
};
