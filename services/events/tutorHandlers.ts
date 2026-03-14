
import { eventBus, AppEvent } from '../../core/events/bus';
import { useStudentStore } from '../store';
import { logger } from '../logger';

/**
 * Global Logic Handlers
 * Orchestrates AI Agent execution based on UI events.
 */
export const initializeTutorHandlers = () => {
  
  // 1. Core Logic: Prompt Submission
  eventBus.on('PROMPT_SUBMITTED', async (event: AppEvent) => {
    const { text, audio, sessionId, agent } = event.payload;
    const studentStore = useStudentStore.getState();
    
    if (!agent) {
        eventBus.emit('SYSTEM_ERROR', { message: "Agent failed to initialize.", context: 'PROMPT_HANDLER' }, { sessionId });
        return;
    }

    try {
      eventBus.emit('VISUAL_UPDATE_REQUIRED', { sessionId }, { status: 'thinking' });
      
      // CONTEXT FIX:
      // We retrieve the latest messages from the Store, which includes the optimistically added user message.
      // We pass this to the agent so it can rebuild its history from the single source of truth.
      // This prevents the agent's internal state from desyncing when components unmount/remount.
      
      let historyContext = [];
        if (sessionId === studentStore.activeSessionId) {
          historyContext = studentStore.activeSessionMessages;
        } else if (sessionId === studentStore.intuitionLabSession.sessionId) {
          historyContext = studentStore.intuitionLabSession.messages;
        } else if (sessionId === studentStore.graphingLabSession.sessionId) {
          historyContext = studentStore.graphingLabSession.messages;
      }

      await agent.sendMessage(text, audio, historyContext);
      
    } catch (e: any) {
      logger.logError('AI_STREAM_FAILURE', e.message, 'Event: PROMPT_SUBMITTED');
      eventBus.emit('SYSTEM_ERROR', { message: "Intelligence core error.", context: 'PROMPT_HANDLER' }, { sessionId });
    }
  });

  // 2. Logic: State Reconciliation (ROUTING LAYER)
  eventBus.on('VISUAL_UPDATE_REQUIRED', (event: AppEvent) => {
    const { messages, canvasState, sessionId } = event.payload;
    const studentStore = useStudentStore.getState();

    // GUARD 1: Main Chat Session
    if (sessionId && studentStore.activeSessionId && sessionId === studentStore.activeSessionId) {
        studentStore.updateActiveSession(messages, canvasState);
    } 
    // GUARD 2: Lab/Graphing Session (ISOLATED)
    else if (sessionId && studentStore.intuitionLabSession.sessionId && sessionId === studentStore.intuitionLabSession.sessionId) {
      studentStore.updateIntuitionLabSession(messages, canvasState);
    }
    else if (sessionId && studentStore.graphingLabSession.sessionId && sessionId === studentStore.graphingLabSession.sessionId) {
      studentStore.updateGraphingLabSession(messages, canvasState);
    }
  });

  // 3. Logic: Environment Reset
  eventBus.on('SESSION_RESET', (event: AppEvent) => {
    const studentStore = useStudentStore.getState();
    if (event.payload?.sessionId === studentStore.activeSessionId) {
        studentStore.clearActiveSession();
    }
  });

  // 4. Logic: Evidence Submission (Verification)
  eventBus.on('EVIDENCE_SUBMITTED', (event: AppEvent) => {
    const { objectiveId, type, confidenceScore, context, topicId } = event.payload;
    const studentStore = useStudentStore.getState();
    
    const studentId = studentStore.students[0]?.id; // Default to first mock student if no active session
    if (studentId) {
        // We pass the objectiveId as topicId temporarily, the store resolves the parent topic.
        // The store handles looking up the topic ID based on the objective ID structure or metadata in real app.
        // For MVP, we assume the UI passed the correct topic context or the store can infer it.
        // NOTE: Ideally payload should include topicId.
        const safeTopicId = topicId || (typeof context === 'object' ? context?.topicId : null) || "General";
        studentStore.submitEvidence(studentId, safeTopicId, { objectiveId, type, confidenceScore, context });
    }
  });

  // 5. Logic: Competency Analysis (Refactored for Strict Mastery)
  eventBus.on('COMPETENCY_UPDATED', (event: AppEvent) => {
    const { topic, achievedObjectiveIds, misconception } = event.payload;
    const studentStore = useStudentStore.getState();
    
    // We assume the current student is the main user or the first in list for mock
    const studentId = studentStore.students[0]?.id;

    if (studentId && achievedObjectiveIds && Array.isArray(achievedObjectiveIds)) {
        studentStore.markObjectivesAchieved(studentId, topic, achievedObjectiveIds);
    }
    
    if (misconception) {
        // Log misconception separately if needed, but it doesn't affect mastery score directly anymore
        console.log(`[Competency] Misconception detected: ${misconception}`);
    }
  });
};
