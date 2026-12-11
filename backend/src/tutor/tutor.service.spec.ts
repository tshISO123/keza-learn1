import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TutorService } from './tutor.service';

/**
 * Unit tests for session ownership and lifecycle. Dependencies are plain mocks
 * (constructed directly; no Nest DI container needed).
 */
describe('TutorService', () => {
  let prisma: any;
  let service: TutorService;

  beforeEach(() => {
    prisma = {
      tutorSession: {
        findFirst: vi.fn(),
        create: vi.fn().mockResolvedValue({ id: 'session-123', topic: 'Algebra' }),
        update: vi.fn().mockResolvedValue({}),
      },
      tutorMessage: { create: vi.fn().mockResolvedValue({}) },
    };
    service = new TutorService(prisma, {} as any, {} as any, {} as any, {} as any);
    vi.spyOn(service as any, 'generateTutorResponse').mockResolvedValue([{ type: 'explanation', content: 'Hi' }]);
  });

  it('starts a new session when none is recent', async () => {
    prisma.tutorSession.findFirst.mockResolvedValue(null);
    const result = await service.startSession('user-1', { topic: 'Algebra' } as any);
    expect(prisma.tutorSession.create).toHaveBeenCalledWith({ data: { userId: 'user-1', topic: 'Algebra' } });
    expect(result).toEqual({ sessionId: 'session-123', response: [{ type: 'explanation', content: 'Hi' }], isResumed: false });
  });

  it('resumes a session started in the last 30 minutes', async () => {
    prisma.tutorSession.findFirst.mockResolvedValue({ id: 'recent-1' });
    const result = await service.startSession('user-1', { topic: 'Algebra' } as any);
    expect(result).toEqual({ sessionId: 'recent-1', isResumed: true });
    expect(prisma.tutorSession.create).not.toHaveBeenCalled();
  });

  it('scopes new sessions to the organisation when one is given', async () => {
    prisma.tutorSession.findFirst.mockResolvedValue(null);
    await service.startSession('user-1', { topic: 'Algebra' } as any, 'org-9');
    expect(prisma.tutorSession.create).toHaveBeenCalledWith({ data: { userId: 'user-1', topic: 'Algebra', organizationId: 'org-9' } });
  });

  it("refuses to post into another user's session", async () => {
    prisma.tutorSession.findFirst.mockResolvedValue({ id: 's1', userId: 'someone-else', topic: 'Algebra' });
    await expect(service.processUserMessage('user-1', 's1', 'hello')).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.tutorMessage.create).not.toHaveBeenCalled();
  });

  it('returns 404 for an unknown session', async () => {
    prisma.tutorSession.findFirst.mockResolvedValue(null);
    await expect(service.processUserMessage('user-1', 'nope', 'hello')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('ends a session by marking it ended (owner only)', async () => {
    prisma.tutorSession.findFirst.mockResolvedValue({ id: 's1', userId: 'user-1' });
    await expect(service.endSession('user-1', 's1')).resolves.toEqual({ success: true, sessionId: 's1', status: 'ended' });
    expect(prisma.tutorSession.update).toHaveBeenCalledWith({ where: { id: 's1' }, data: { status: 'ended' } });

    prisma.tutorSession.findFirst.mockResolvedValue({ id: 's1', userId: 'someone-else' });
    await expect(service.endSession('user-1', 's1')).rejects.toBeInstanceOf(ForbiddenException);
  });
});
