
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { api } from './api';
import { getPlatformStorage } from '../core/storage/adapter';
import { generateUUID } from './uuid';

type SyncAction = {
    id: string;
    type: 'PROGRESS_UPDATE' | 'LESSON_COMPLETE' | 'NOTE_CREATE' | 'MODULE_DELETE';
    payload: any;
    timestamp: number;
    retryCount: number;
    lastAttemptAt?: number;
};

interface SyncState {
    queue: SyncAction[];
    isSyncing: boolean;
    addToQueue: (type: SyncAction['type'], payload: any) => void;
    removeFromQueue: (id: string) => void;
    setSyncing: (status: boolean) => void;
    updateRetryCount: (id: string) => void;
}

export const useSyncStore = create(
    persist<SyncState>(
        (set) => ({
            queue: [],
            isSyncing: false,
            addToQueue: (type, payload) => set(state => ({
                queue: [...state.queue, { 
                    id: generateUUID(), 
                    type, 
                    payload, 
                    timestamp: Date.now(),
                    retryCount: 0
                }]
            })),
            removeFromQueue: (id) => set(state => ({
                queue: state.queue.filter(item => item.id !== id)
            })),
            setSyncing: (status) => set({ isSyncing: status }),
            updateRetryCount: (id) => set(state => ({
                queue: state.queue.map(item => 
                    item.id === id ? { ...item, retryCount: item.retryCount + 1, lastAttemptAt: Date.now() } : item
                )
            }))
        }),
        { 
            name: 'keza_sync_queue_v1',
            storage: createJSONStorage(() => getPlatformStorage('large')) 
        }
    )
);

/**
 * SyncManager
 * CONCURRENCY PROTECTION: Uses a strict isSyncing lock to prevent parallel loops.
 */
export class SyncManager {
    private MAX_RETRIES = 5;
    private syncInterval: number | null = null;
    private lockKey = 'keza_sync_lock_v1';
    private lockTtl = 30000; // 30s
    private lockOwner = `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;

    constructor() {
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => {
                this.processQueue();
            });
            this.syncInterval = window.setInterval(() => {
                if (navigator.onLine) this.processQueue();
            }, 30000);

            // Clean up on unload
            window.addEventListener('beforeunload', () => this.shutdown());
        }
    }

    private shutdown() {
        if (this.syncInterval) {
            clearInterval(this.syncInterval);
            this.syncInterval = null;
        }
        try {
            const lock = localStorage.getItem(this.lockKey);
            if (lock) {
                const parsed = JSON.parse(lock);
                if (parsed.owner === this.lockOwner) localStorage.removeItem(this.lockKey);
            }
        } catch (e) {
            // ignore
        }
    }

    /**
     * Try to acquire a simple localStorage-based lock to avoid multiple tabs processing simultaneously.
     */
    private tryAcquireLock(): boolean {
        try {
            // If running in a non-browser environment (tests), localStorage may be absent.
            if (typeof localStorage === 'undefined') return true;
            const now = Date.now();
            const raw = localStorage.getItem(this.lockKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed.expires > now && parsed.owner !== this.lockOwner) {
                    return false; // someone else holds the lock
                }
            }

            const entry = { owner: this.lockOwner, expires: now + this.lockTtl };
            localStorage.setItem(this.lockKey, JSON.stringify(entry));
            // Double-check we were able to set it
            const verify = JSON.parse(localStorage.getItem(this.lockKey) || '{}');
            return verify.owner === this.lockOwner;
        } catch (e) {
            return false;
        }
    }

    private releaseLock() {
        try {
            const raw = localStorage.getItem(this.lockKey);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed.owner === this.lockOwner) localStorage.removeItem(this.lockKey);
        } catch (e) {
            // ignore
        }
    }

    processQueue = async () => {
        const store = useSyncStore.getState();
        // LOCK CHECK: Atomic Gate
        if (store.queue.length === 0 || store.isSyncing) return;

        // Acquire cross-tab lock to avoid duplicated work
        if (!this.tryAcquireLock()) return;

        store.setSyncing(true);
        
        try {
            // Process in chronological order (FIFO)
            const queue = [...store.queue].sort((a, b) => a.timestamp - b.timestamp);
            
            for (const item of queue) {
                const backoffTime = Math.pow(2, item.retryCount) * 1000;
                const lastAttempt = item.lastAttemptAt || item.timestamp;
                const timeSinceLastAttempt = Date.now() - lastAttempt;

                if (item.retryCount > 0 && timeSinceLastAttempt < backoffTime) continue;

                if (item.retryCount >= this.MAX_RETRIES) {
                    store.removeFromQueue(item.id);
                    continue;
                }

                try {
                    await this.processItem(item);
                    store.removeFromQueue(item.id);
                } catch (e: any) {
                    // increment retry and set lastAttemptAt
                    store.updateRetryCount(item.id);
                    if (e && e.status >= 400 && e.status < 500) {
                        store.removeFromQueue(item.id);
                    } else {
                        // Server or Network error: Stop queue processing for this cycle
                        break; 
                    }
                }
            }
        } finally {
            // UNLOCK: Ensure flag is reset even on crash
            store.setSyncing(false);
            this.releaseLock();
        }
    };

    private async processItem(item: SyncAction) {
        switch (item.type) {
            case 'PROGRESS_UPDATE':
                // Use progress logging for progress updates when possible
                try {
                    return await api.progress.logActivity(item.payload);
                } catch (e) {
                    // fallback: analytics start if payload shape matches
                    return await api.analytics.logSessionStart(item.payload.topic);
                }
            case 'LESSON_COMPLETE':
                return await api.progress.logActivity(item.payload);
            case 'MODULE_DELETE':
                return await api.modules.delete(item.payload.courseId, item.payload.moduleId);
            default:
                throw new Error(`Invalid sync type: ${item.type}`);
        }
    }
}

export const syncManager = new SyncManager();
