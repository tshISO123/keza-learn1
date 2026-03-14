
import React from 'react';
import { UserRole } from '../types';
import { Feature, FeatureStores } from './types';
import { safeLazy } from '../components/common/lazy';

// --- Component Imports ---
const TeacherDashboard = safeLazy(() => import('../components/teacher/TeacherDashboard').then(m => ({ default: m.TeacherDashboard })), "Teacher Dashboard");
const ParentDashboard = safeLazy(() => import('../components/parent/ParentDashboard').then(m => ({ default: m.ParentDashboard })), "Parent Dashboard");
const StudentDashboard = safeLazy(() => import('../components/student/StudentDashboard').then(m => ({ default: m.StudentDashboard })), "Student Dashboard");
const StudentCourseView = safeLazy(() => import('../components/student/StudentCourseView').then(m => ({ default: m.StudentCourseView })), "Course View");
const HeadmasterDashboard = safeLazy(() => import('../components/headmaster/HeadmasterDashboard').then(m => ({ default: m.HeadmasterDashboard })), "Headmaster Dashboard");
const HeadmasterStaff = safeLazy(() => import('../components/headmaster/HeadmasterStaff').then(m => ({ default: m.HeadmasterStaff })), "Staff View");
const HeadmasterAnalytics = safeLazy(() => import('../components/headmaster/HeadmasterAnalytics').then(m => ({ default: m.HeadmasterAnalytics })), "Analytics");
const InteractiveTutor = safeLazy(() => import('../components/student/InteractiveTutor').then(m => ({ default: m.InteractiveTutor })), "AI Tutor");
const IntuitionLabView = safeLazy(() => import('../components/student/IntuitionLabView').then(m => ({ default: m.IntuitionLabView })), "Intuition Lab");
const GraphingTutor = safeLazy(() => import('../components/student/GraphingTutor').then(m => ({ default: m.GraphingTutor })), "Graphing Tool");
const StudyGroup = safeLazy(() => import('../components/student/StudyGroup').then(m => ({ default: m.StudyGroup })), "Study Group");

// --- Feature Registry ---
export const FEATURES: Feature[] = [
    // HEADMASTER
    {
        id: 'dashboard',
        roles: [UserRole.HEADMASTER],
        component: HeadmasterDashboard
    },
    {
        id: 'staff',
        roles: [UserRole.HEADMASTER],
        component: HeadmasterStaff
    },
    {
        id: 'analytics',
        roles: [UserRole.HEADMASTER],
        component: HeadmasterAnalytics
    },
    {
        id: 'home', // Default fallback for Headmaster
        roles: [UserRole.HEADMASTER],
        component: HeadmasterDashboard
    },

    // TEACHER
    {
        id: 'dashboard',
        roles: [UserRole.TEACHER, UserRole.ADMIN],
        component: TeacherDashboard
    },

    // PARENT
    {
        id: 'dashboard',
        roles: [UserRole.PARENT],
        component: ParentDashboard
    },

    // STUDENT
    {
        id: 'dashboard',
        roles: [UserRole.STUDENT],
        component: StudentDashboard,
        propsMapper: (stores: FeatureStores) => ({
            onSelectCourse: (id: string) => stores.ui.navigateTo('course_view', id)
        })
    },
    {
        id: 'course_view',
        roles: [UserRole.STUDENT],
        component: StudentCourseView,
        propsMapper: (stores: FeatureStores) => {
            const course = stores.content.courses.find((c) => c.id === stores.ui.activeCourseId);
            const currentUser = stores.auth.currentUser;
            const student = stores.student.students.find((s) => s.id === currentUser?.id) || {
                id: currentUser?.id,
                name: currentUser?.name,
                grade: currentUser?.grade || '10',
                engagementScore: 0,
                masteryScore: 0,
                skills: {},
                objectiveProgress: {},
                evidenceLedger: [],
                topicEngagement: {},
                assignments: [],
                dailyActivityLog: []
            };
            return {
                course,
                student,
                onBack: () => stores.ui.navigateTo('dashboard')
            };
        }
    },
    {
        id: 'tutor_session',
        roles: [UserRole.STUDENT],
        component: InteractiveTutor,
        propsMapper: (stores: FeatureStores) => {
            const course = stores.content.courses.find((c) => c.id === stores.ui.activeCourseId);
            const fallbackModule = course?.modules?.[0];
            const topic = stores.ui.activeIntuitionTopic || fallbackModule?.title || 'Mentorship';
            const module = course?.modules?.find((m) => m.title === topic || m.id === topic) || fallbackModule;
            const topicCatalog = (course?.modules || []).map((m) => ({
                id: m.id,
                title: m.title,
                objectives: (m.learningObjectives || []).map((lo) => ({
                    id: lo.id,
                    description: lo.description,
                    bloomLevel: lo.bloomLevel,
                })),
            }));
            return {
                onBack: () => stores.ui.navigateTo('course_view', stores.ui.activeCourseId),
                context: {
                    courseId: course?.id,
                    subject: course?.subject || 'General',
                    topic,
                    topicId: module?.id || topic,
                    grade: stores.auth.currentUser?.grade,
                    classTopics: course?.modules?.map(m => m.title) || stores.content.classTopics,
                    learningObjectives: module?.learningObjectives || [],
                    topicCatalog,
                }
            };
        }
    },
    {
        id: 'intuition_lab',
        roles: [UserRole.STUDENT],
        component: IntuitionLabView,
        propsMapper: (stores: FeatureStores) => ({
            onBack: () => stores.ui.navigateTo('course_view', stores.ui.activeCourseId),
            topic: stores.ui.activeIntuitionTopic || undefined
        })
    },
    {
        id: 'graphing_lab',
        roles: [UserRole.STUDENT],
        component: GraphingTutor,
        propsMapper: (stores: FeatureStores) => ({
            onBack: () => stores.ui.navigateTo('course_view', stores.ui.activeCourseId)
        })
    },
    {
        id: 'study_group',
        roles: [UserRole.STUDENT],
        component: StudyGroup
    }
];

export const resolveFeature = (role: UserRole, viewId: string): Feature | undefined => {
    // 1. Try exact match
    let feature = FEATURES.find(f => f.id === viewId && f.roles.includes(role));
    
    // 2. Headmaster fallback special case
    if (!feature && role === UserRole.HEADMASTER) {
        feature = FEATURES.find(f => f.id === 'home' && f.roles.includes(role));
    }
    
    // 3. General Fallback to Dashboard if specific view not found for role
    if (!feature) {
        // e.g. if a student tries to access 'analytics', fallback to student dashboard
        feature = FEATURES.find(f => f.id === 'dashboard' && f.roles.includes(role));
    }

    return feature;
};
