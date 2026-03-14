import { Test, TestingModule } from '@nestjs/testing';
import { TutorService } from './tutor.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProgressService } from '../progress/progress.service';
import { PromptBuilderService } from './prompt-builder.service';

// Fix for TypeScript namespace issues in tests
declare const jest: any;
declare const describe: any;
declare const beforeEach: any;
declare const it: any;
declare const expect: any;

describe('TutorService', () => {
  let service: TutorService;
  let prisma: PrismaService;

  const mockPrismaService = {
    tutorSession: {
      create: jest.fn().mockResolvedValue({ id: 'session-123', topic: 'Math' }),
      findUnique: jest.fn().mockResolvedValue({ id: 'session-123', topic: 'Math' }),
    },
    tutorMessage: {
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    user: {
      findUnique: jest.fn().mockResolvedValue({ id: 'user-1', name: 'Test User' }),
    },
  };

  const mockProgressService = {
    getStudentProgress: jest.fn().mockResolvedValue({ mastery: [], misconceptions: [] }),
    logActivity: jest.fn(),
  };

  const mockPromptBuilder = {
    buildSystemPrompt: jest.fn().mockReturnValue('System Prompt'),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TutorService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: ProgressService, useValue: mockProgressService },
        { provide: PromptBuilderService, useValue: mockPromptBuilder },
      ],
    }).compile();

    service = module.get<TutorService>(TutorService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should start a session', async () => {
    // Mock the internal GoogleGenAI call or spy on generateTutorResponse
    // For this unit test we verify the orchestration logic
    jest.spyOn(service as any, 'generateTutorResponse').mockResolvedValue([{ type: 'explanation', content: 'Hi' }]);
    
    const result = await service.startSession('user-1', { topic: 'Math' });
    
    // FIX: Cast prisma to any to access 'tutorSession'
    expect((prisma as any).tutorSession.create).toHaveBeenCalledWith({
      data: { userId: 'user-1', topic: 'Math' }
    });
    expect(result).toHaveProperty('sessionId');
    expect(result.response).toEqual([{ type: 'explanation', content: 'Hi' }]);
  });
});