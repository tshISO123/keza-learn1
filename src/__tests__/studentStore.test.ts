
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useStudentStore } from '@/services/stores/studentStore';
import { useContentStore } from '@/services/stores/contentStore';
import { MasteryLevel } from '@/types';

// Mock dependencies
vi.mock('@/services/api', () => ({
  api: {
    tutor: { saveSession: vi.fn() },
    progress: { logActivity: vi.fn() }
  }
}));

describe('Student Store Logic', () => {
  beforeEach(() => {
    // Reset store state before each test
    useStudentStore.setState({
      students: [{ 
          id: 'u3', 
          name: 'Test Student', 
          role: 'STUDENT', 
          username: 'test', 
          engagementScore: 50,
          masteryScore: 0,
          skills: {},
          objectiveProgress: {},
          evidenceLedger: [],
          topicEngagement: {
            Algebra: {
              topicId: 'Algebra',
              totalSeconds: 300,
              activeInteractions: 5,
              contentCoverage: 0.2,
              lastInteraction: Date.now()
            }
          },
          assignments: [],
          dailyActivityLog: []
      } as any],
      activeSessionMessages: [],
      activeSessionId: null
    });

    useContentStore.setState({
      courses: [
        {
          id: 'course-1',
          title: 'Algebra',
          subject: 'Mathematics',
          modules: [
            {
              id: 'mod-1',
              title: 'Algebra',
              learningObjectives: [{ id: 'obj-1' }]
            }
          ]
        } as any
      ]
    });
  });

  it('should initialize an active session correctly', () => {
    const { setActiveSession } = useStudentStore.getState();
    const sessionId = 'sess-123';
    
    setActiveSession(sessionId, [], { mode: 'none', data: null });
    
    const state = useStudentStore.getState();
    expect(state.activeSessionId).toBe(sessionId);
    expect(state.activeSessionMessages).toEqual([]);
  });

  it('should update session messages', () => {
    const { setActiveSession, updateActiveSession } = useStudentStore.getState();
    setActiveSession('sess-1', [], { mode: 'none', data: null });

    const newMsg = { id: '1', role: 'user', text: 'Hello', blocks: [], sender: 'user', timestamp: Date.now() };
    updateActiveSession([newMsg] as any);

    const state = useStudentStore.getState();
    expect(state.activeSessionMessages).toHaveLength(1);
    expect(state.activeSessionMessages[0].text).toBe('Hello');
  });

  it('should calculate mastery score based on evidence', () => {
    const { submitEvidence } = useStudentStore.getState();
    const studentId = 'u3';
    const topicId = 'Algebra';

    // Mock content store lookup by injecting data into the mock
    // Note: In a real integration test, we'd mock useContentStore as well. 
    // Here we rely on the store's internal logic handling missing content gracefully 
    // or we assume the mock data in the store is present.
    
    // Simulate submitting high-confidence evidence
    submitEvidence(studentId, topicId, {
      objectiveId: 'obj-1',
      type: 'quiz',
      confidenceScore: 0.9,
      context: 'Correct answer'
    });

    const state = useStudentStore.getState();
    const student = state.students.find(s => s.id === studentId);
    
    // Check if evidence was logged
    expect(student?.evidenceLedger).toHaveLength(1);
    expect(student?.evidenceLedger[0].confidenceScore).toBe(0.9);
  });

  it('should gate evidence when engagement is insufficient', () => {
    const { submitEvidence } = useStudentStore.getState();
    useStudentStore.setState((state) => ({
      students: state.students.map((s) =>
        s.id === 'u3'
          ? {
              ...s,
              topicEngagement: {
                ...s.topicEngagement,
                Algebra: {
                  topicId: 'Algebra',
                  totalSeconds: 0,
                  activeInteractions: 0,
                  contentCoverage: 0,
                  lastInteraction: Date.now()
                }
              }
            }
          : s
      )
    }));

    submitEvidence('u3', 'Algebra', {
      objectiveId: 'obj-1',
      type: 'quiz',
      confidenceScore: 0.9,
      context: 'Correct answer'
    });

    const student = useStudentStore.getState().students.find(s => s.id === 'u3');
    expect(student?.evidenceLedger).toHaveLength(1);
    expect(student?.evidenceLedger[0].confidenceScore).toBeLessThan(0.3);
    expect(student?.evidenceLedger[0].context).toContain('[GATED: Insufficient Time]');
    expect(student?.objectiveProgress?.['obj-1']).not.toBe('achieved');
  });

  it('should mark objectives achieved with distinct strong evidence', () => {
    const { submitEvidence } = useStudentStore.getState();

    submitEvidence('u3', 'Algebra', {
      objectiveId: 'obj-1',
      type: 'quiz',
      confidenceScore: 0.9,
      context: 'Correct answer'
    });

    submitEvidence('u3', 'Algebra', {
      objectiveId: 'obj-1',
      type: 'explanation',
      confidenceScore: 0.95,
      context: 'Explained clearly'
    });

    const student = useStudentStore.getState().students.find(s => s.id === 'u3');
    expect(student?.objectiveProgress?.['obj-1']).toBe('achieved');
    expect(student?.skills?.['Algebra']).toBe(MasteryLevel.GREEN);
  });

  it('should keep intuition and graphing lab sessions isolated', () => {
    const { setIntuitionLabSession, setGraphingLabSession, updateGraphingLabSession } = useStudentStore.getState();

    setIntuitionLabSession('int-1', [{ id: 'i1' } as any], { mode: 'intuition', data: {} });
    setGraphingLabSession('graph-1', [{ id: 'g1' } as any], { mode: 'scientific', data: {} });

    updateGraphingLabSession([{ id: 'g2' } as any], { mode: 'scientific', data: { commands: [] } });

    const state = useStudentStore.getState();
    expect(state.intuitionLabSession.sessionId).toBe('int-1');
    expect(state.intuitionLabSession.messages[0].id).toBe('i1');
    expect(state.graphingLabSession.messages[0].id).toBe('g2');
  });
});
