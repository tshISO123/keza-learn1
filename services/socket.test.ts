import { describe, it, expect, vi, beforeEach } from 'vitest';
import { socketService } from '@/services/socket';

const mockSocket = {
  connected: false,
  on: vi.fn(),
  emit: vi.fn(),
  off: vi.fn(),
  disconnect: vi.fn()
};

vi.mock('socket.io-client', () => ({
  io: vi.fn(() => mockSocket)
}));

vi.mock('@/services/api', () => ({
  api: {
    getToken: vi.fn(() => null)
  }
}));

describe('SocketService', () => {
  beforeEach(() => {
    socketService.disconnect();
    (socketService as any).activeRooms.clear();
    mockSocket.on.mockClear();
    mockSocket.emit.mockClear();
    mockSocket.off.mockClear();
  });

  it('should track rooms even before connection', () => {
    socketService.joinSession('room-1');
    expect((socketService as any).activeRooms.has('room-1')).toBe(true);
  });
});
