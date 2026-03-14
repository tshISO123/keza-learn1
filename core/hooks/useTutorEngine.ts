
import { useState, useRef, useEffect, useCallback } from 'react';
import { useStore, useStudentStore } from '../services/store';
import { useEvent } from './useEvent';
import { actionExecutor } from '../services/ai/actionExecutor';
import { aiManager } from '../services/ai/index'; // Updated Import
import { TutorMessage } from '../types';
import { getSubjectConfig } from '../registry/index';
import { socketService } from '../services/socket';
import { api } from '../services/api';
import { toast } from '../services/toast';
import { getTutorAgentCtor } from './getTutorAgent';

export const useTutorEngine = (context?: any, sessionId?: string) => {
    const { currentUser, isOffline, activeSessionMessages, activeCanvasState, activeSessionId, setActiveSession, updateActiveSession } = useStore();
    const { emit, useEventListener } = useEvent();
    
    const [status, setStatus] = useState<'idle' | 'thinking' | 'acting' | 'error'>('idle');
    const agentRef = useRef<any | null>(null);
    const safetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const statusRef = useRef(status);

    useEffect(() => { statusRef.current = status; }, [status]);

    const subjectConfig = getSubjectConfig(context?.subject || 'Mathematics');

    // AUTO-SWITCH: Offline vs Online
    useEffect(() => {
        if (isOffline) {
            aiManager.switchProvider('local');
        } else {
            aiManager.switchProvider('gemini');
        }
    }, [isOffline]);

    // ... (Keep existing Session Sync logic lines 45-80) ...
    // SYNC: Ensure the store reflects the provided sessionId or auto-generates one
    useEffect(() => {
        const initSession = async () => {
            const effectiveId = sessionId || activeSessionId;

            if (sessionId && activeSessionId !== sessionId) {
                setActiveSession(sessionId, activeSessionMessages || [], activeCanvasState || { mode: 'none', data: {} });
                socketService.joinSession(sessionId);
            } 
            else if (!effectiveId) {
                let newId = `sess-${Date.now()}`;
                if (!isOffline) {
                    try {
                        const res = await api.tutor.startSession(context?.topic || "General");
                        newId = res.sessionId;
                    } catch (e) {
                        // Silent fallback
                    }
                }
                setActiveSession(newId, [], { mode: 'none', data: {} });
                socketService.joinSession(newId);
            }
        };
        initSession();
    }, [activeSessionId, sessionId, isOffline]);

    // Initialize Agent
    useEffect(() => {
        const effectiveSessionId = sessionId || activeSessionId;
        if (!effectiveSessionId) return;

        const needsInit = !agentRef.current || (typeof agentRef.current.getSessionId === 'function' && agentRef.current.getSessionId() !== effectiveSessionId);
        
        if (needsInit) {
            (async () => {
                try {
                    const AgentCtor = await getTutorAgentCtor();
                    agentRef.current = new AgentCtor({
                        ai: aiManager, // Pass the Manager interface, not specific service
                        executor: actionExecutor,
                        context: { ...context, studentName: currentUser?.name },
                        sessionId: effectiveSessionId,
                        config: subjectConfig,
                        initialCanvasState: activeCanvasState
                    }, activeSessionMessages || []);
                } catch (e) {
                    console.warn('[TutorEngine] Agent initialization failed', e);
                    agentRef.current = null;
                }
            })();
        }
    }, [sessionId, activeSessionId, context, currentUser, subjectConfig, activeSessionMessages]);

    // ... (Keep existing Event Listeners and Message Handlers) ...

    const handleSendMessage = async (text: string, mediaData?: string) => { 
        let effectiveSessionId = sessionId || activeSessionId;
        
        if (!effectiveSessionId) {
            effectiveSessionId = `sess-${Date.now()}`;
            setActiveSession(effectiveSessionId, activeSessionMessages || [], activeCanvasState || { mode: 'none', data: {} });
            socketService.joinSession(effectiveSessionId);
        }

        const tempUserMsg: TutorMessage = {
            id: `user-opt-${Date.now()}`,
            sender: 'user', role: 'user', text: text,
            blocks: [{ type: 'explanation', content: text }],
            timestamp: Date.now(), image: mediaData
        };
        
        const latestMessages = useStudentStore.getState().activeSessionMessages || [];
        updateActiveSession([...latestMessages, tempUserMsg], activeCanvasState);

        if (!agentRef.current) {
            try {
                const AgentCtor = await getTutorAgentCtor();
                agentRef.current = new AgentCtor({
                    ai: aiManager, // Pass Manager
                    executor: actionExecutor,
                    context: { ...context, studentName: currentUser?.name },
                    sessionId: effectiveSessionId,
                    config: subjectConfig,
                    initialCanvasState: activeCanvasState
                }, [...latestMessages, tempUserMsg]);
            } catch (e) { }
        }

        if (status === 'error') setStatus('idle');

        emit('PROMPT_SUBMITTED', { 
            text, 
            audio: mediaData,
            sessionId: effectiveSessionId, 
            agent: agentRef.current 
        });
    };

    // ... (Keep reset logic) ...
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
        sessionId: sessionId || activeSessionId,
        updateActiveSession
    };
};
