
import { useState, useRef, useEffect, useCallback } from 'react';
import { useStore, useStudentStore } from '../services/store';
import { useEvent } from './useEvent';
import { actionExecutor } from '../services/ai/actionExecutor';
import { geminiService } from '../services/gemini';
import { TutorMessage } from '../types';
import { getSubjectConfig } from '../registry/index';
import { socketService } from '../services/socket';
import { api } from '../services/api';
import { toast } from '../services/toast';

export type { TutorMessage };

import { getTutorSessionAgentCtor } from './getTutorSessionAgent';

export const useTutorEngine = (context?: any, sessionId?: string) => {
    const { currentUser, isOffline, activeSessionMessages, activeCanvasState, activeSessionId, setActiveSession, updateActiveSession, logEngagement } = useStore();
    const { emit, useEventListener } = useEvent();
    
    // Initialize status to 'idle' immediately to allow user interaction.
    const [status, setStatus] = useState<'idle' | 'thinking' | 'acting' | 'error'>('idle');
    const [mode, setMode] = useState<'cloud' | 'local'>(isOffline ? 'local' : 'cloud');
    
    const agentRef = useRef<any | null>(null);
    const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const statusRef = useRef(status);

    useEffect(() => { statusRef.current = status; }, [status]);

    // Get specialized configuration for the current subject
    const subjectConfig = getSubjectConfig(context?.subject || 'Mathematics', { courseId: context?.courseId });

    // SAFETY: Watchdog timer for stuck states
    useEffect(() => {
        if (status === 'thinking' || status === 'acting') {
            if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
            safetyTimerRef.current = setTimeout(() => {
                console.warn("[TutorEngine] Safety timeout triggered. Forcing idle state.");
                setStatus('error');
                toast.error("Response Timeout", "Thandi is taking too long to respond. Please try again.");
            }, 45000); // 45s Hard Limit
        } else {
            if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current);
        }
        return () => { if (safetyTimerRef.current) clearTimeout(safetyTimerRef.current); };
    }, [status]);

    // SYNC: Ensure the store reflects the provided sessionId or auto-generates one
    useEffect(() => {
        const initSession = async () => {
            const effectiveId = sessionId || activeSessionId;

            // Scenario 1: External Session ID provided (e.g. from Lesson), but Store not synced yet
            if (sessionId && activeSessionId !== sessionId) {
                console.debug(`[TutorEngine] Syncing store to provided sessionId: ${sessionId}`);
                setActiveSession(sessionId, activeSessionMessages || [], activeCanvasState || { mode: 'none', data: {} });
                socketService.joinSession(sessionId);
            } 
            // Scenario 2: No Session ID exists (Fresh Start)
            else if (!effectiveId) {
                let newId = `sess-${Date.now()}`;
                
                // Try backend handshake if online
                if (!isOffline) {
                    try {
                        const res = await api.tutor.startSession(context?.topic || "General");
                        newId = res.sessionId;
                    } catch (e) {
                        console.warn("[TutorEngine] Backend init failed, falling back to local ID");
                    }
                }
                
                console.debug(`[TutorEngine] Initializing new session: ${newId}`);
                setActiveSession(newId, [], { mode: 'none', data: {} });
                socketService.joinSession(newId);
            }
        };
        
        initSession();
    }, [activeSessionId, sessionId, isOffline, context?.topic, setActiveSession]); 

    useEffect(() => {
        if (!currentUser || !context?.topic) return;
        const startedAt = Date.now();
        return () => {
            const duration = (Date.now() - startedAt) / 1000;
            logEngagement(currentUser.id, duration, 'tutor', context.topic);
        };
    }, [currentUser, context?.topic, logEngagement]);

    // Initialize or Reset Agent with Subject Specialization
    useEffect(() => {
        const effectiveSessionId = sessionId || activeSessionId;
        if (!effectiveSessionId) return;

        const needsInit = !agentRef.current || (typeof agentRef.current.getSessionId === 'function' && agentRef.current.getSessionId() !== effectiveSessionId);
        
        if (needsInit) {
            (async () => {
                console.debug(`[TutorEngine] specialized Thandi (${subjectConfig.name}) binding to: ${effectiveSessionId}`);
                try {
                    const AgentCtor = await getTutorSessionAgentCtor();
                    agentRef.current = new AgentCtor({
                        ai: geminiService,
                        executor: actionExecutor,
                        context: { ...context, studentName: currentUser?.name },
                        sessionId: effectiveSessionId,
                        config: subjectConfig,
                        initialCanvasState: activeCanvasState
                    }, activeSessionMessages || []);
                } catch (e) {
                    // If dynamic import fails, keep agentRef null and continue; UI should still function offline.
                    console.warn('[TutorEngine] Agent initialization skipped due to import failure');
                    agentRef.current = null;
                }
            })();
        }
    }, [sessionId, activeSessionId, context, currentUser, subjectConfig, activeSessionMessages, activeCanvasState]);

    // LISTEN: React to UI status updates from the bus
    useEventListener('VISUAL_UPDATE_REQUIRED', (event) => {
        if (event.metadata?.status) {
            setStatus(event.metadata.status);
        }
        // Fallback: If we get a message update but no status update, assume we are done thinking
        else if (event.payload?.messages && statusRef.current === 'thinking') {
             setStatus('idle');
        }
    });

    useEventListener('SYSTEM_ERROR', (event) => {
        setStatus('error');
    });

    const handleSendMessage = async (text: string, mediaData?: string) => { // Renamed audio -> mediaData for clarity
        let effectiveSessionId = sessionId || activeSessionId;
        
        // Guard: If session isn't ready, auto-generate one to prevent message loss
        if (!effectiveSessionId) {
            effectiveSessionId = `sess-${Date.now()}`;
            console.warn("[TutorEngine] Session auto-created on send:", effectiveSessionId);
            setActiveSession(effectiveSessionId, activeSessionMessages || [], activeCanvasState || { mode: 'none', data: {} });
            socketService.joinSession(effectiveSessionId);
        }

        // OPTIMISTIC UPDATE: Show message immediately
        const tempUserMsg: TutorMessage = {
            id: `user-opt-${Date.now()}`,
            sender: 'user',
            role: 'user',
            text: text,
            blocks: [{ type: 'explanation', content: text }],
            timestamp: Date.now(),
            image: mediaData
        };
        
        // Push to store immediately so UI updates
        const latestMessages = useStudentStore.getState().activeSessionMessages || [];
        updateActiveSession([...latestMessages, tempUserMsg], activeCanvasState);

        // Ensure agent is ready with the latest state (including the new message if needed, 
        // though agent.sendMessage will add it internally too. We trust agent synchronization).
        if (!agentRef.current) {
            try {
                const AgentCtor = await getTutorSessionAgentCtor();
                // Include optimistic message so agent sees the full history immediately
                agentRef.current = new AgentCtor({
                    ai: geminiService,
                    executor: actionExecutor,
                    context: { ...context, studentName: currentUser?.name },
                    sessionId: effectiveSessionId,
                    config: subjectConfig,
                    initialCanvasState: activeCanvasState
                }, [...latestMessages, tempUserMsg]);
            } catch (e) {
                console.warn('[TutorEngine] Could not initialize agent on send:', e);
                agentRef.current = null;
            }
        }

        // Reset status to error if we are stuck, otherwise thinking
        if (status === 'error') setStatus('idle');

        emit('PROMPT_SUBMITTED', { 
            text, 
            audio: mediaData, // Mapping mediaData to 'audio' field as per existing EventBus contract
            sessionId: effectiveSessionId, 
            agent: agentRef.current 
        });
    };

    const resetChat = useCallback(() => {
        const effectiveSessionId = sessionId || activeSessionId;
        agentRef.current = null;
        emit('SESSION_RESET', { sessionId: effectiveSessionId });
        setStatus('idle');
    }, [sessionId, activeSessionId, emit]);

    return { 
        messages: activeSessionMessages || [], 
        status, 
        handleSendMessage, 
        resetChat, 
        canvasState: activeCanvasState || { mode: 'none', data: {} },
        mode,
        sessionId: sessionId || activeSessionId,
        updateActiveSession
    };
};
