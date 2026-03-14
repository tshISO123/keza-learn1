
import { useState, useRef, useEffect } from 'react';
import { useStore } from '../services/store';
import { useEvent } from './useEvent';
import { actionExecutor } from '../services/ai/actionExecutor';
import { geminiService } from '../services/gemini';
import { getSubjectConfig } from '../registry/index';
import { socketService } from '../services/socket';
import { getIntuitionLabAgentCtor } from './getIntuitionLabAgent';

/**
 * useIntuitionEngine
 * 
 * Dedicated AI orchestrator for the Intuition Lab.
 * Focuses on generating visual scenes, animations, and conceptual explanations.
 */
export const useIntuitionEngine = () => {
    const { currentUser, intuitionLabSession, setIntuitionLabSession, updateIntuitionLabSession } = useStore();
    const { emit, useEventListener } = useEvent();
    
    const [status, setStatus] = useState<'idle' | 'thinking' | 'acting' | 'error'>('idle');
    const agentRef = useRef<any | null>(null);
    const subjectConfig = getSubjectConfig('intuition-lab');

    // 1. Initialization: Setup Intuition Session
    useEffect(() => {
        const userId = currentUser?.id || 'guest';
        const requiredSessionId = `intuition-lab-${userId}`;

        if (intuitionLabSession.sessionId !== requiredSessionId) {
            console.log("[IntuitionEngine] Booting visual core:", requiredSessionId);
            setIntuitionLabSession(requiredSessionId, [], { mode: 'intuition', data: {} });
            socketService.joinSession(requiredSessionId);
        } else if (!agentRef.current) {
            socketService.joinSession(requiredSessionId);
        }
    }, [currentUser?.id, intuitionLabSession.sessionId, setIntuitionLabSession]);

    // 2. Agent Binding
    useEffect(() => {
        if (!intuitionLabSession.sessionId) return;
        
        if (!agentRef.current || (typeof agentRef.current.getSessionId === 'function' && agentRef.current.getSessionId() !== intuitionLabSession.sessionId)) {
            (async () => {
                const initialState = intuitionLabSession.canvasState || { mode: 'intuition', data: {} };
                try {
                    const AgentCtor = await getIntuitionLabAgentCtor();
                    agentRef.current = new AgentCtor({
                        ai: geminiService,
                        executor: actionExecutor,
                        context: { 
                            subject: 'intuition-lab',
                            topic: 'Visual Intuition Laboratory', 
                            studentName: currentUser?.name 
                        },
                        sessionId: intuitionLabSession.sessionId,
                        config: subjectConfig,
                        initialCanvasState: initialState
                    }, intuitionLabSession.messages);
                } catch (e) {
                    console.warn('[IntuitionEngine] Agent load failed:', e);
                    agentRef.current = null;
                }
            })();
        }
    }, [intuitionLabSession.sessionId, currentUser, subjectConfig]);

    // 3. Event Handling
    useEventListener('VISUAL_UPDATE_REQUIRED', (event) => {
        if (event.payload.sessionId !== intuitionLabSession.sessionId) return;

        if (event.metadata?.status) {
            setStatus(event.metadata.status);
        } else if (event.payload?.messages && status === 'thinking') {
             setStatus('idle');
        }

        const { messages, canvasState } = event.payload;
        if (messages || canvasState) {
            updateIntuitionLabSession(messages, canvasState);
        }
    });

    useEventListener('SYSTEM_ERROR', (event) => {
        if (event.metadata?.sessionId && event.metadata.sessionId !== intuitionLabSession.sessionId) return;
        setStatus('error');
    });

    const handleSendMessage = async (text: string) => {
        if (!intuitionLabSession.sessionId) return;
        if (!agentRef.current) { console.error("[IntuitionEngine] Agent not ready"); return; }
        
        if (status === 'error') setStatus('idle');

        emit('PROMPT_SUBMITTED', { 
            text, 
            sessionId: intuitionLabSession.sessionId, 
            agent: agentRef.current 
        });
    };

    return { 
        messages: intuitionLabSession.messages || [], 
        status, 
        handleSendMessage, 
        canvasState: intuitionLabSession.canvasState || { mode: 'intuition', data: {} },
        sessionId: intuitionLabSession.sessionId
    };
};
