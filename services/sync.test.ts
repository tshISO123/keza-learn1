
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useSyncStore, SyncManager } from './sync';

describe('SyncManager - Offline Resilience', () => {
    beforeEach(() => {
        useSyncStore.setState({ queue: [], isSyncing: false });
        vi.useFakeTimers();
    });

    it('should process queue in FIFO order', async () => {
        const store = useSyncStore.getState();
        store.addToQueue('PROGRESS_UPDATE', { topic: 'A' });
        store.addToQueue('PROGRESS_UPDATE', { topic: 'B' });

        const syncManager = new SyncManager();
        const processSpy = vi.spyOn(syncManager as any, 'processItem').mockResolvedValue({});

        await syncManager.processQueue();

        expect(processSpy).toHaveBeenCalledTimes(2);
        // Verify order by payload
        expect((processSpy.mock.calls[0][0] as any).payload.topic).toBe('A');
        expect((processSpy.mock.calls[1][0] as any).payload.topic).toBe('B');
    });

    it('should apply exponential backoff on failure', async () => {
        const store = useSyncStore.getState();
        store.addToQueue('PROGRESS_UPDATE', { topic: 'Fail' });
        const item = store.queue[0];

        const syncManager = new SyncManager();
        vi.spyOn(syncManager as any, 'processItem').mockRejectedValue({ status: 500 });

        // First attempt
        await syncManager.processQueue();
        expect(useSyncStore.getState().queue[0].retryCount).toBe(1);

        // Immediate second attempt should be skipped due to backoff
        await syncManager.processQueue();
        expect(useSyncStore.getState().queue[0].retryCount).toBe(1);

        // Fast forward 2.5 seconds (2^1 * 1000 = 2000ms wait)
        vi.advanceTimersByTime(2500);
        await syncManager.processQueue();
        expect(useSyncStore.getState().queue[0].retryCount).toBe(2);
    });

    it('should drop 4xx errors from queue to prevent poison pill loops', async () => {
        const store = useSyncStore.getState();
        store.addToQueue('PROGRESS_UPDATE', { topic: 'BadData' });

        const syncManager = new SyncManager();
        vi.spyOn(syncManager as any, 'processItem').mockRejectedValue({ status: 400 });

        await syncManager.processQueue();

        expect(useSyncStore.getState().queue.length).toBe(0);
    });
});
