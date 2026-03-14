import { TutorAgent } from './tutor.agent';
import { IAiService, IActionExecutor } from '../../../core/interfaces';
// Import SubjectConfig to satisfy the TutorAgent constructor requirements.
import { SubjectConfig } from '../../../registry/index';

declare const jest: any;
declare const describe: any;
declare const beforeEach: any;
declare const it: any;
declare const expect: any;

describe('TutorAgent', () => {
  let agent: TutorAgent;
  let mockAi: IAiService;
  let mockExecutor: IActionExecutor;

  beforeEach(() => {
    mockAi = {
      chatStream: jest.fn(),
      generateContent: jest.fn(),
      getCanvasToolDefinition: jest.fn().mockReturnValue({ name: 'updateCanvas' }),
      getCompetencyToolDefinition: jest.fn().mockReturnValue({ name: 'assessCompetency' })
    };
    mockExecutor = {
      execute: jest.fn()
    };
    
    // Create a mock SubjectConfig for testing.
    // FIX: Added missing 'visuals' property to satisfy SubjectConfig interface requirement.
    const mockConfig: SubjectConfig = {
      id: 'test-subject',
      name: 'Test Subject',
      systemInstruction: 'Test system instruction',
      tools: [],
      // Fix: added missing toolbarType property to satisfy SubjectConfig interface requirement
      toolbarType: 'none',
      visuals: {
        primaryColor: 'indigo',
        secondaryColor: 'blue',
        icon: 'ph-calculator',
        pulseColor: 'bg-indigo-500',
        // Added missing theme property
        theme: 'slate'
      }
    };

    // Fix: Added missing config property to align with TutorAgent constructor requirements.
    agent = new TutorAgent({
      ai: mockAi,
      executor: mockExecutor,
      context: { studentName: 'Test', topic: 'Algebra' },
      sessionId: 'test-session-id',
      config: mockConfig
    }, [
      { 
        id: 'ai-init', 
        sender: 'ai', 
        role: 'model', 
        text: 'Hello, I am Thandi.', 
        timestamp: Date.now(), 
        blocks: [{ type: 'explanation', content: 'Hello, I am Thandi.' }] 
      }
    ]);
  });

  it('should initialize with an opening message', () => {
    const state = agent.getState();
    expect(state.messages.length).toBe(1);
    expect(state.messages[0].role).toBe('model');
  });

  it('should process user messages and update history', async () => {
    // Simplified async generator mock
    const mockStream = async function*() {
      yield { text: JSON.stringify([{ type: 'explanation', content: 'Hello' }]) };
    };
    (mockAi.chatStream as any).mockReturnValue(mockStream());

    await agent.sendMessage('Hi Thandi');
    const state = agent.getState();
    expect(state.messages.find(m => m.role === 'user')).toBeDefined();
    expect(state.messages.length).toBe(3); // Init, User, Model
  });
});