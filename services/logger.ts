
import { useUiStore } from './stores/uiStore';

// Fixed: Added missing AI-related error types to support Gemini service logging across different modalities
export type ErrorType = 
    | 'AI_STREAM_FAILURE' 
    | 'AI_FAILURE' 
    | 'AI_AUDIO_FAILURE' 
    | 'AI_LIVE_ERROR' 
    | 'AI_LIVE_INIT_FAILURE' 
    | 'AI_TTS_FAILURE' 
    | 'DATA_CORRUPTION' 
    | 'NETWORK_ERROR' 
    | 'AUTH_FAILURE' 
    | 'UI_CRASH' 
    | 'SYNC_CONFLICT';

interface ErrorLog {
    timestamp: string;
    error_type: ErrorType;
    context: string;
    user_action: string;
    details?: any;
    isOffline: boolean;
}

const SENSITIVE_KEYS = ['password', 'token', 'apiKey', 'secret', 'key', 'email', 'id_number'];

/**
 * Recursively scrubs sensitive keys from objects before logging.
 */
function sanitize(data: any): any {
    if (!data || typeof data !== 'object') return data;
    
    if (Array.isArray(data)) {
        return data.map(item => sanitize(item));
    }

    const clean: any = {};
    for (const key in data) {
        const isSensitive = SENSITIVE_KEYS.some(sk => key.toLowerCase().includes(sk));
        if (isSensitive) {
            clean[key] = '[REDACTED]';
        } else if (typeof data[key] === 'object') {
            clean[key] = sanitize(data[key]);
        } else {
            clean[key] = data[key];
        }
    }
    return clean;
}

class AppLogger {
    private logs: ErrorLog[] = [];
    private MAX_LOGS = 50;
    
    // Sampling rate (0.0 to 1.0). 1.0 = Log everything. 0.1 = Log 10% of non-critical errors.
    private SAMPLE_RATE = process.env.NODE_ENV === 'production' ? 0.2 : 1.0;

    /**
     * Logs a structured error event.
     */
    logError(type: ErrorType, context: string, user_action: string, details?: any) {
        const isCritical = type.includes('CRASH') || type.includes('AUTH') || type.includes('DATA');
        
        // Sampling Logic: Skip non-critical logs based on random chance in production
        if (!isCritical && Math.random() > this.SAMPLE_RATE) {
            return;
        }

        const isOffline = typeof navigator !== 'undefined' ? !navigator.onLine : false;
        
        const entry: ErrorLog = {
            timestamp: new Date().toISOString(),
            error_type: type,
            context,
            user_action,
            details: sanitize(details),
            isOffline
        };

        // 1. Output to console for developers (structured)
        // In production, we might want to silence this unless it's critical
        if (process.env.NODE_ENV !== 'production' || isCritical) {
            console.group(`[Keza Logger] ${type}`);
            console.error("Context:", context);
            console.info("Action:", user_action);
            if (details) console.dir(entry.details);
            console.groupEnd();
        }

        // 2. Persist in memory for troubleshooting
        this.logs.unshift(entry);
        if (this.logs.length > this.MAX_LOGS) {
            this.logs.pop();
        }

        // 3. Optional: Sync to backend if online
        // In a real high-scale app, we would batch these sending them every X seconds
        // rather than immediately to save bandwidth.
        if (!isOffline && isCritical) {
            // fetch('/api/telemetry', { method: 'POST', body: JSON.stringify(entry) }).catch(() => {});
        }
    }

    getRecentLogs() {
        return this.logs;
    }
}

export const logger = new AppLogger();
