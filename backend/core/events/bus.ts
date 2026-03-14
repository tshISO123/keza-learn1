
export type AppEventType = 
  | 'PROMPT_SUBMITTED' 
  | 'STREAM_CHUNK_RECEIVED' 
  | 'TOOL_CALL_DETECTED' 
  | 'VISUAL_UPDATE_REQUIRED' 
  | 'COMPETENCY_UPDATED' 
  | 'SESSION_RESET'
  | 'SYSTEM_ERROR'
  | 'PEER_MESSAGE_RECEIVED';

export interface AppEvent<T = any> {
  type: AppEventType;
  payload: T;
  timestamp: number;
  metadata?: Record<string, any>;
}

type Handler = (event: AppEvent) => void;

/**
 * High-performance Event Bus with Debugging Transparency.
 * Standard format: [EVENT] <EventName> fired with payload: <Data>
 */
class EventBus {
  private listeners: Map<AppEventType, Set<Handler>> = new Map();
  private history: AppEvent[] = [];
  private readonly MAX_HISTORY = 100;

  constructor() {
    // Expose for console debugging
    if (typeof window !== 'undefined') {
      (window as any).kezaEvents = {
        getHistory: () => this.history,
        clearHistory: () => { this.history = []; },
        emit: (type: AppEventType, payload: any) => this.emit(type, payload)
      };
    }
  }

  on(type: AppEventType, handler: Handler) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type)!.add(handler);
    return () => this.off(type, handler);
  }

  off(type: AppEventType, handler: Handler) {
    this.listeners.get(type)?.delete(handler);
  }

  /**
   * Primary signal broadcast with styled logging.
   */
  emit(type: AppEventType, payload: any, metadata?: Record<string, any>) {
    const event: AppEvent = {
      type,
      payload,
      timestamp: Date.now(),
      metadata
    };

    // Standard Log Format for debugging
    console.log(
      `%c[EVENT] ${type}%c fired with payload:`, 
      'color: #2E67F6; font-weight: bold; background: #F0F5FF; padding: 2px 4px; border-radius: 4px;',
      'color: inherit; font-weight: normal;',
      payload
    );

    // Track in history
    this.history.unshift(event);
    if (this.history.length > this.MAX_HISTORY) {
        this.history.pop();
    }

    this.listeners.get(type)?.forEach(handler => {
        try {
            handler(event);
        } catch (err) {
            console.error(`[EventBus] Handler crashed for ${type}:`, err);
        }
    });
  }
}

export const eventBus = new EventBus();