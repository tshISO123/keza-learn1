
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Student, TutorState, TopicMastery, MasteryLevel, SyncStatus, TutorMessage, CanvasState, ActivityLog, ObjectiveEvidence, EngagementMetrics, EngagementThreshold } from '../../types';
import { MOCK_STUDENTS } from '../../data/mockData';
import { DEMO_MODE } from '../../core/config';
import { useSyncStore } from '../sync';
import { api } from '../api';
import { getPlatformStorage } from '../../core/storage/adapter';
import { useContentStore } from './contentStore';
import { generateUUID } from '../uuid'; 

// DEFAULT THRESHOLDS (The Gate)
const DEFAULT_GATE: EngagementThreshold = {
    minSeconds: 300, 
    minInteractions: 5, 
    minCoverage: 0.2 
};

interface StudentState {
    students: Student[];
    tutorState: TutorState;
    processedTransactionIds: Set<string>; 
    
    // Active Session State
    activeSessionId: string | null;
    activeSessionMessages: TutorMessage[];
    activeCanvasState: CanvasState;

    intuitionLabSession: {
        sessionId: string | null;
        messages: TutorMessage[];
        canvasState: CanvasState;
    };

    graphingLabSession: {
        sessionId: string | null;
        messages: TutorMessage[];
        canvasState: CanvasState;
    };

    pendingUpdates: Array<{ type: 'PROGRESS', payload: any }>;

    reconcileWithServer: (studentId: string, serverData: Partial<Student>) => void;
    submitEvidence: (studentId: string, topicId: string, evidence: Omit<ObjectiveEvidence, 'id' | 'timestamp'>) => void;
    markObjectivesAchieved: (studentId: string, topicId: string, objectiveIds: string[]) => void;
    processNightlyUpdates: (studentId: string) => Promise<void>;
    addCoins: (amount: number, transactionId?: string) => void;
    logEngagement: (studentId: string, durationSeconds: number, activityType: string, topic?: string) => void;
    recordLabReflection: (studentId: string, topicId: string, prompt: string, response: string) => void;
    enrollStudent: (user: any) => void;
    removeStudent: (id: string) => void;
    setActiveSession: (sessionId: string, messages: TutorMessage[], canvasState: CanvasState) => void;
    updateActiveSession: (messages?: TutorMessage[], canvasState?: CanvasState) => void;
    clearActiveSession: () => void;
    commitSessionData: () => Promise<void>; 
    setIntuitionLabSession: (sessionId: string, messages: TutorMessage[], canvasState: CanvasState) => void;
    updateIntuitionLabSession: (messages?: TutorMessage[], canvasState?: CanvasState) => void;
    setGraphingLabSession: (sessionId: string, messages: TutorMessage[], canvasState: CanvasState) => void;
    updateGraphingLabSession: (messages?: TutorMessage[], canvasState?: CanvasState) => void;
    setStudents: (students: Student[]) => void; // Added for Seeding
    assignIntervention: (studentId: string, teacherId: string, teacherName: string, plan?: string) => void;
}

export const useStudentStore = create(
    persist<StudentState>(
        (set, get) => ({
            students: DEMO_MODE ? MOCK_STUDENTS : [],
            tutorState: { studentId: 'u3', mastery: {} },
            processedTransactionIds: new Set(),
            pendingUpdates: [],
            activeSessionId: null,
            activeSessionMessages: [],
            activeCanvasState: { mode: 'none', data: null },

            intuitionLabSession: {
                sessionId: null,
                messages: [],
                canvasState: { mode: 'intuition', data: null }
            },

            graphingLabSession: {
                sessionId: null,
                messages: [],
                canvasState: { mode: 'scientific', data: null }
            },

            setStudents: (students) => set({ students }), // Implementation
            assignIntervention: (studentId, teacherId, teacherName, plan) => set(state => ({
                students: state.students.map(s => s.id === studentId
                    ? { ...s, intervention: { teacherId, teacherName, plan, assignedAt: Date.now() } }
                    : s)
            })),

            reconcileWithServer: (studentId, serverData) => set(state => ({
                students: state.students.map(s => {
                    if (s.id !== studentId) return s;
                    const localIsDirty = s.sync?.status === 'pending';
                    if (localIsDirty && (serverData.sync?.version || 0) <= (s.sync?.version || 0)) {
                        return s; 
                    }
                    return { ...s, ...serverData, sync: { ...serverData.sync, status: 'synced', lastSyncedAt: Date.now() } } as Student;
                })
            })),

            submitEvidence: (studentId, topicId, evidenceInput) => {
                const contentStore = useContentStore.getState();

                set(state => {
                    let totalObjectives = 0;
                    let topicObjectives: string[] = [];
                    let objectiveExists = false;
                    let thresholds = DEFAULT_GATE;

                    for (const c of contentStore.courses) {
                        const modules = c.modules || [];
                        const mod = modules.find(m => m.title === topicId || m.id === topicId); 
                         if (mod) {
                             topicObjectives = mod.learningObjectives?.map(lo => lo.id) || [];
                             totalObjectives = topicObjectives.length;
                             objectiveExists = topicObjectives.includes(evidenceInput.objectiveId);
                             if (mod.engagementThresholds) thresholds = mod.engagementThresholds;
                             break;
                         }
                    }

                    if (totalObjectives === 0 || !objectiveExists) return state; 

                    const updatedStudents = state.students.map(s => {
                        if (s.id === studentId) {
                            const topicMetrics = s.topicEngagement?.[topicId] || { 
                                topicId, totalSeconds: 0, activeInteractions: 0, contentCoverage: 0, lastInteraction: 0 
                            };

                            const isTimeMet = topicMetrics.totalSeconds >= thresholds.minSeconds;
                            const isInteractionMet = topicMetrics.activeInteractions >= thresholds.minInteractions;
                            
                            let effectiveConfidence = evidenceInput.confidenceScore;
                            let rejectionReason = null;

                            if (!isTimeMet) {
                                effectiveConfidence *= 0.1;
                                rejectionReason = "Insufficient Time";
                            } else if (!isInteractionMet) {
                                effectiveConfidence *= 0.5;
                            }

                            const isEvidenceValid = effectiveConfidence >= 0.3;

                            const newEvidence: ObjectiveEvidence = {
                                ...evidenceInput,
                                id: generateUUID(),
                                timestamp: Date.now(),
                                confidenceScore: effectiveConfidence,
                                engagementSnapshot: topicMetrics,
                                context: rejectionReason ? `[GATED: ${rejectionReason}] ${evidenceInput.context}` : evidenceInput.context
                            };

                            const currentLedger = [...(s.evidenceLedger || []), newEvidence];
                            const currentProgress = { ...s.objectiveProgress };

                            if (isEvidenceValid) {
                                const objectiveEvidence = currentLedger.filter(e => e.objectiveId === evidenceInput.objectiveId && e.confidenceScore >= 0.3);
                                const validEvidence = objectiveEvidence.filter(e => e.confidenceScore > 0.7);
                                const distinctTypes = new Set(validEvidence.map(e => e.type));
                                
                                let status: 'not_started' | 'in_progress' | 'achieved' = 'not_started';
                                if (objectiveEvidence.length > 0) status = 'in_progress';
                                if (validEvidence.length >= 2 && distinctTypes.size >= 2) status = 'achieved';
                                
                                currentProgress[evidenceInput.objectiveId] = status;
                            }

                            const achievedCount = topicObjectives.filter(oid => currentProgress[oid] === 'achieved').length;
                            const newScore = Math.min(100, Math.round((achievedCount / totalObjectives) * 100));

                            let newLevel = MasteryLevel.NOT_STARTED;
                            if (newScore > 0) newLevel = MasteryLevel.RED;
                            if (newScore >= 40) newLevel = MasteryLevel.YELLOW;
                            if (newScore >= 80) newLevel = MasteryLevel.GREEN;

                            const newSkills = { ...s.skills, [topicId]: newLevel };

                            return {
                                ...s,
                                evidenceLedger: currentLedger,
                                objectiveProgress: currentProgress,
                                masteryScore: newScore, 
                                skills: newSkills,
                                lastActive: Date.now(),
                                sync: {
                                    status: 'pending',
                                    version: (s.sync?.version || 0) + 1,
                                    lastSyncedAt: s.sync?.lastSyncedAt || 0
                                }
                            } as Student;
                        }
                        return s;
                    });

                    return { students: updatedStudents };
                });
            },

            markObjectivesAchieved: (studentId, topicId, objectiveIds) => {
                const state = get();
                objectiveIds.forEach(objId => {
                    state.submitEvidence(studentId, topicId, {
                        objectiveId: objId,
                        type: 'explanation',
                        confidenceScore: 0.9,
                        context: 'Verified by Thandi AI conversation analysis'
                    });
                });
            },

            logEngagement: (studentId, duration, type, topic) => {
                set(state => ({
                    students: state.students.map(s => {
                        if (s.id !== studentId) return s;
                        
                        const newLog: ActivityLog = {
                            id: generateUUID(),
                            timestamp: Date.now(),
                            type: type.toUpperCase() as any,
                            topicId: topic || 'General',
                            details: `Engaged for ${Math.round(duration)}s`
                        };

                        const currentMetrics = s.topicEngagement?.[topic || 'General'] || {
                            topicId: topic || 'General',
                            totalSeconds: 0,
                            activeInteractions: 0,
                            contentCoverage: 0,
                            lastInteraction: 0
                        };

                        const updatedMetrics: EngagementMetrics = {
                            ...currentMetrics,
                            totalSeconds: currentMetrics.totalSeconds + duration,
                            activeInteractions: currentMetrics.activeInteractions + 1,
                            lastInteraction: Date.now()
                        };

                        const newTopicEngagement = {
                            ...(s.topicEngagement || {}),
                            [topic || 'General']: updatedMetrics
                        };
                        
                        return { 
                            ...s, 
                            dailyActivityLog: [...(s.dailyActivityLog || []), newLog],
                            engagementScore: Math.min(100, s.engagementScore + 1),
                            topicEngagement: newTopicEngagement
                        };
                    })
                }));
            },

            recordLabReflection: (studentId, topicId, prompt, response) => {
                set(state => ({
                    students: state.students.map(s => {
                        if (s.id !== studentId) return s;

                        const newLog: ActivityLog = {
                            id: generateUUID(),
                            timestamp: Date.now(),
                            type: 'LAB',
                            topicId: topicId || 'General',
                            details: `Prompt: ${prompt || 'Reflection'} | Response: ${response}`
                        };

                        return {
                            ...s,
                            dailyActivityLog: [...(s.dailyActivityLog || []), newLog]
                        };
                    })
                }));
            },

            processNightlyUpdates: async (studentId: string) => {
                try {
                    const summary = await api.analytics.getDailyStudentSummary(studentId);
                    if (!summary) return;

                    set(state => ({
                        students: state.students.map(s => {
                            if (s.id !== studentId) return s;

                            return {
                                ...s,
                                skills: summary.skills || s.skills,
                                masteryScore: typeof summary.masteryScore === 'number' ? summary.masteryScore : s.masteryScore,
                                dailySummary: {
                                    dateKey: summary.dateKey,
                                    createdAt: summary.createdAt,
                                    updatedAt: summary.updatedAt,
                                    summary: summary.summary,
                                    stats: summary.stats
                                },
                                lastAnalysisDate: Date.now()
                            } as Student;
                        })
                    }));
                } catch {
                    // No-op: summary unavailable
                }
            },

            addCoins: (amount, transactionId) => {
                const state = get();
                if (transactionId && state.processedTransactionIds.has(transactionId)) return;
            },

            commitSessionData: async () => {
                const { activeSessionId, activeSessionMessages } = get();
                if (activeSessionId && activeSessionMessages.length > 0) {
                     try {
                         await api.tutor.saveSession(activeSessionId, activeSessionMessages);
                     } catch(e) {}
                }
            },

            enrollStudent: (user) => set(state => ({
                students: [...state.students, {
                    ...user,
                    engagementScore: 0,
                    masteryScore: 0,
                    skills: {},
                    objectiveProgress: {}, 
                    evidenceLedger: [], 
                    topicEngagement: {}, 
                    assignments: [],
                    lastActive: Date.now(),
                    sync: { version: 1, status: 'synced', lastSyncedAt: Date.now() },
                    dailyActivityLog: []
                }]
            })),

            removeStudent: (id) => set(state => ({
                students: state.students.filter(s => s.id !== id)
            })),

            setActiveSession: (sessionId, messages, canvasState) => set({
                activeSessionId: sessionId,
                activeSessionMessages: messages,
                activeCanvasState: canvasState
            }),

            updateActiveSession: (messages, canvasState) => set(state => ({
                activeSessionMessages: messages || state.activeSessionMessages,
                activeCanvasState: canvasState || state.activeCanvasState
            })),

            clearActiveSession: () => set({
                activeSessionId: null,
                activeSessionMessages: [],
                activeCanvasState: { mode: 'none', data: null }
            }),

            setIntuitionLabSession: (sessionId, messages, canvasState) => set({
                intuitionLabSession: { sessionId, messages, canvasState }
            }),

            updateIntuitionLabSession: (messages, canvasState) => set(state => ({
                intuitionLabSession: {
                    ...state.intuitionLabSession,
                    messages: messages || state.intuitionLabSession.messages,
                    canvasState: canvasState || state.intuitionLabSession.canvasState
                }
            })),

            setGraphingLabSession: (sessionId, messages, canvasState) => set({
                graphingLabSession: { sessionId, messages, canvasState }
            }),

            updateGraphingLabSession: (messages, canvasState) => set(state => ({
                graphingLabSession: {
                    ...state.graphingLabSession,
                    messages: messages || state.graphingLabSession.messages,
                    canvasState: canvasState || state.graphingLabSession.canvasState
                }
            })),
        }),
        {
            name: 'keza_student_v100_final', 
            storage: createJSONStorage(() => getPlatformStorage('large')),
            partialize: (state) => ({ 
                activeSessionId: state.activeSessionId,
                activeSessionMessages: state.activeSessionMessages,
                activeCanvasState: state.activeCanvasState,
                intuitionLabSession: state.intuitionLabSession,
                graphingLabSession: state.graphingLabSession,
                tutorState: state.tutorState,
                students: state.students.map(s => ({ ...s, dailyActivityLog: s.dailyActivityLog || [] }))
            }) as any,
        }
    )
);
