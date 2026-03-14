
import { useState, useRef, useEffect } from 'react';
import { useStore } from '../services/store';
import { useEvent } from './useEvent';
import { actionExecutor } from '../services/ai/actionExecutor';
import { geminiService } from '../services/gemini';
import { getSubjectConfig } from '../registry/index';
import { socketService } from '../services/socket';
import { CanvasState } from '../types';

/**
 * useGraphingEngine (Lab Engine)
 * 
 * Provides a dedicated, isolated AI instance for "Lab" activities (Graphing & Intuition).
 * Ensures that Lab context does not pollute the main Tutor Chat history.
 */
export const useGraphingEngine = () => {
    const { currentUser, isOffline, graphingLabSession, setGraphingLabSession, updateGraphingLabSession } = useStore();
    const { emit, useEventListener } = useEvent();
    
    const [status, setStatus] = useState<'idle' | 'thinking' | 'acting' | 'error'>('idle');
    const agentRef = useRef<any | null>(null);
    const subjectConfig = getSubjectConfig('graphing-lab');

    // 1. Initialization: Create or Restore Unique Lab Session
    useEffect(() => {
        const userId = currentUser?.id || 'guest';
        // Distinct Session ID format to prevent collision with main chat
        const requiredSessionId = `graphing-lab-${userId}`;

        if (graphingLabSession.sessionId !== requiredSessionId) {
            console.log("[LabEngine] Initializing isolated session:", requiredSessionId);
            // Reset Lab Store Slice
            setGraphingLabSession(requiredSessionId, [], { mode: 'scientific', data: {} });
            socketService.joinSession(requiredSessionId);
        } else if (!agentRef.current) {
            // Restore agent if session exists but agent doesn't (e.g. refresh)
            console.log("[LabEngine] Restoring agent context");
            socketService.joinSession(requiredSessionId);
        }
    }, [currentUser?.id, graphingLabSession.sessionId, setGraphingLabSession]);

    // 2. Initialize Agent (Only once per session ID)
    useEffect(() => {
        if (!graphingLabSession.sessionId) return;
        
        // Only initialize if agent is missing OR session ID changed.
        if (!agentRef.current || (typeof agentRef.current.getSessionId === 'function' && agentRef.current.getSessionId() !== graphingLabSession.sessionId)) {
            (async () => {
                // Pass the current canvas state so the agent knows what's already on the board
                const initialState = graphingLabSession.canvasState || { mode: 'scientific', data: {} };
                try {
                    const AgentCtor = await (await import('./getTutorAgent')).getTutorAgentCtor();
                    agentRef.current = new AgentCtor({
                        ai: geminiService,
                        executor: actionExecutor,
                        context: { 
                            subject: 'graphing-lab',
                            topic: 'Graphing Laboratory', 
                            studentName: currentUser?.name 
                        },
                        sessionId: graphingLabSession.sessionId,
                        config: subjectConfig,
                        initialCanvasState: initialState
                    }, graphingLabSession.messages);
                    console.log("[LabEngine] Agent Isolated & Ready.");
                } catch (e) {
                    console.warn('[LabEngine] TutorAgent import failed, operating without agent:', e);
                    agentRef.current = null;
                }
            })();
        }
    }, [graphingLabSession.sessionId, currentUser, subjectConfig]);

    // 3. Specialized Event Listener (Scoped to Lab Session)
    useEventListener('VISUAL_UPDATE_REQUIRED', (event) => {
        // STRICT ID CHECK: Only process events meant for this lab session
        if (event.payload.sessionId !== graphingLabSession.sessionId) return;

        if (event.metadata?.status) {
            setStatus(event.metadata.status);
        } else if (event.payload?.messages && status === 'thinking') {
             setStatus('idle');
        }

        // Note: Actual store update is handled in tutorHandlers.ts for reliability.
        // We only listen here to update local UI status (loading spinners etc).
    });

    useEventListener('SYSTEM_ERROR', (event) => {
        if (event.metadata?.sessionId && event.metadata.sessionId !== graphingLabSession.sessionId) return;
        setStatus('error');
    });

    // 4. Send Message Handler
    const handleSendMessage = async (text: string) => {
        if (!graphingLabSession.sessionId) return;
        
        if (!agentRef.current) {
             console.error("[LabEngine] Agent not ready");
             return;
        }

        if (status === 'error') setStatus('idle');

        // Emit with explicit session ID so the EventBus routes it correctly
        emit('PROMPT_SUBMITTED', { 
            text, 
            sessionId: graphingLabSession.sessionId, 
            agent: agentRef.current 
        });
    };

    // 5. Manual Plot Handler (Injects state into Agent)
    const plotFunction = (formula: string) => {