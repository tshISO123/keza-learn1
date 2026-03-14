
import { useState, useEffect } from 'react';
import { useStore } from '../services/store';
import { socketService } from '../services/socket';
import { CanvasState, TutorMessage } from '../types';

/**
 * useGraphingEngine
 * 
 * Local graphing engine for the Graphing Calculator.
 * Intentionally AI-free: plotting is deterministic and formula-driven.
 */
export const useGraphingEngine = () => {
    const { currentUser, graphingLabSession, setGraphingLabSession, updateGraphingLabSession } = useStore();
    
     const [status, setStatus] = useState<'idle' | 'thinking' | 'acting' | 'error'>('idle');

    // 1. Initialization: Setup Graphing Session
    useEffect(() => {
        const userId = currentUser?.id || 'guest';
        const requiredSessionId = `graphing-lab-${userId}`;

        if (graphingLabSession.sessionId !== requiredSessionId) {
            console.log("[GraphingEngine] Booting scientific core:", requiredSessionId);
            setGraphingLabSession(requiredSessionId, [], { mode: 'scientific', data: {} });
            socketService.joinSession(requiredSessionId);
        } else {
            socketService.joinSession(requiredSessionId);
        }
    }, [currentUser?.id, graphingLabSession.sessionId, setGraphingLabSession]);

    const isLikelyFormula = (text: string) => /[x^]|sin\(|cos\(|tan\(|log\(|ln\(|sqrt\(|abs\(/i.test(text);

    const extractFormula = (text: string): string | null => {
        const trimmed = text.trim();
        const prefixed = trimmed.match(/^(?:plot|graph|draw)\s*[:\-]?\s*(.+)$/i);
        if (prefixed?.[1]) return prefixed[1].trim();
        if (isLikelyFormula(trimmed)) return trimmed;
        return null;
    };

    const appendMessages = (userText: string, assistantText: string) => {
        const now = Date.now();
        const userMsg: TutorMessage = {
            id: `graph-user-${now}`,
            sender: 'user',
            role: 'user',
            text: userText,
            blocks: [{ type: 'explanation', content: userText }],
            timestamp: now
        };

        const aiMsg: TutorMessage = {
            id: `graph-local-${now + 1}`,
            sender: 'ai',
            role: 'model',
            text: assistantText,
            blocks: [{ type: 'explanation', content: assistantText }],
            timestamp: now + 1
        };

        const nextMessages = [...(graphingLabSession.messages || []), userMsg, aiMsg];
        updateGraphingLabSession(nextMessages, undefined);
    };

    // 2. Local-only chat handler (no model call)
    const handleSendMessage = async (text: string) => {
        if (!graphingLabSession.sessionId) return;

        setStatus('thinking');
        const formula = extractFormula(text);

        if (formula) {
            addPlotFunction(formula);
            appendMessages(text, `Plotted locally: ${formula}. Graphing Lab is running in local mode (AI disabled).`);
        } else {
            appendMessages(
                text,
                'Graphing Lab runs locally without AI. Use plot commands like "plot x^2" or enter a formula in the plot input.'
            );
        }

        setStatus('idle');
    };

    // 3. Manual plot handlers
    const plotFunction = (formula: string, bounds?: { minX: number; maxX: number; minY: number; maxY: number }) => {
        if (!formula.trim()) return;
        const newCanvasState: CanvasState = {
            mode: 'scientific',
            title: `Plot: ${formula}`,
            data: {
                commands: [{ type: 'plot', formula: formula, label: formula }],
                isGraph: true,
                bounds: bounds || undefined
            }
        };
        updateGraphingLabSession(undefined, newCanvasState);
    };

    const addPlotFunction = (formula: string, bounds?: { minX: number; maxX: number; minY: number; maxY: number }) => {
        if (!formula.trim()) return;
        const currentData = (graphingLabSession.canvasState as any)?.data || {};
        const existingCommands = Array.isArray(currentData.commands) ? currentData.commands : [];
        const nextCommands = [...existingCommands, { type: 'plot', formula: formula, label: formula }];

        const newCanvasState: CanvasState = {
            mode: 'scientific',
            title: `Plots: ${nextCommands.length}`,
            data: {
                ...currentData,
                commands: nextCommands,
                isGraph: true,
                bounds: bounds || currentData.bounds || undefined
            }
        };
        updateGraphingLabSession(undefined, newCanvasState);
    };

    return { 
        messages: graphingLabSession.messages || [], 
        status, 
        handleSendMessage,
        plotFunction,
        addPlotFunction,
        canvasState: graphingLabSession.canvasState || { mode: 'scientific', data: {} },
        sessionId: graphingLabSession.sessionId
    };
};
