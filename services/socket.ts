
import { io, Socket } from 'socket.io-client';
import { api } from './api';
import { eventBus } from '../core/events/bus';

class SocketService {
    private socket: Socket | null = null;
    private listeners: Map<string, Function[]> = new Map();
    private activeRooms: Set<string> = new Set();
    private emitQueue: Array<{ event: string; data: any; ts: number }> = [];
    private MAX_QUEUE = 200;

    connect() {
        const token = api.getToken();
        if (this.socket && this.socket.connected) return;

        const options: Record<string, any> = {
            transports: ['websocket'],
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 10,
            reconnectionDelay: 1000
        };

        if (token) {
            options.auth = { token };
        }

        this.socket = io('/', options);

        this.socket.on('connect', () => {
            console.log('[Socket] Link established with cloud logic core.');
            this.activeRooms.forEach(room => this.joinSession(room));

            // Drain queued emits (best-effort)
            while (this.emitQueue.length > 0 && this.socket?.connected) {
                const item = this.emitQueue.shift();
                try {
                    this.socket?.emit(item!.event, item!.data);
                } catch (e) {
                    console.warn('[Socket] Failed to emit queued event', e);
                    if (item) this.emitQueue.unshift(item);
                    break;
                }
            }
        });

        // --- BRIDGE: Socket -> EventBus ---
        this.socket.on('visualUpdate', (data: any) => {
            // Bridge visual updates to the global event bus
            eventBus.emit('VISUAL_UPDATE_REQUIRED', {
                sessionId: data.sessionId,
                canvasState: data.canvasState
            });
        });

        this.socket.on('peerResponse', (data: any) => {
            // Dispatch peer messages to the UI
            eventBus.emit('PEER_MESSAGE_RECEIVED', data);
        });
        // ----------------------------------

        this.socket.on('disconnect', (reason) => {
            console.warn('[Socket] Link severed:', reason);
        });

        this.socket.on('error', (err) => {
            console.error('[Socket] Signal fault:', err);
        });

        this.listeners.forEach((callbacks, event) => {
            callbacks.forEach(cb => this.socket?.on(event, cb as any));
        });
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.activeRooms.clear();
            // Caller intentionally disconnected; clear queued emits to avoid unexpected replays
            this.emitQueue = [];
        }
    }

    joinSession(sessionId: string) {
        this.activeRooms.add(sessionId);

        if (this.socket?.connected) {
            this.socket.emit('joinSession', { sessionId });
            return;
        }

        this.connect();
    }

    leaveSession(sessionId: string) {
        if (this.socket?.connected) {
            this.socket.emit('leaveSession', { sessionId });
            this.activeRooms.delete(sessionId);
        }
    }

    emit(event: string, data: any) {
        if (this.socket?.connected) {
            this.socket.emit(event, data);
            return;
        }

        // Queue the emit for later delivery
        try {
            if (this.emitQueue.length >= this.MAX_QUEUE) this.emitQueue.shift();
            this.emitQueue.push({ event, data, ts: Date.now() });
        } catch (e) {
            // best-effort: ignore queueing failures
        }

        // Attempt to connect so queued events get delivered
        this.connect();
    }

    // AI Chat
    sendMessage(userId: string, sessionId: string, content: string) {
        this.emit('sendMessage', { userId, sessionId, content });
    }

    // Human Chat
    sendPeerMessage(userId: string, username: string, sessionId: string, content: string) {
        this.emit('peerMessage', { userId, username, sessionId, content });
    }

    on(event: string, callback: Function) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)?.push(callback);

        if (this.socket) {
            this.socket.on(event, callback as any);
        }
    }

    off(event: string, callback: Function) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
        if (this.socket) {
            this.socket.off(event, callback as any);
        }
    }

    isConnected() {
        return this.socket?.connected || false;
    }
}

export const socketService = new SocketService();
