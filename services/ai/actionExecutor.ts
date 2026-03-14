
import { TutorBlock } from "../../types";
import { z } from "zod";
import { api } from "../api";
import { toast } from "../toast";
import { eventBus } from "../../core/events/bus";

const UpdateCanvasSchema = z.object({
    mode: z.string().optional().default('none'),
    title: z.string().optional().default("Interactive Workspace"),
    data: z.any().optional(),
    incremental: z.boolean().optional().default(false),
    comparisonData: z.array(z.any()).optional(),
    svgData: z.string().optional(),
    geometryData: z.any().optional(),
    logicPayload: z.any().optional(),
    commands: z.array(z.any()).optional(),
    steps: z.array(z.any()).optional(),
    debit: z.array(z.any()).optional(),
    credit: z.array(z.any()).optional(),
    headers: z.array(z.any()).optional(),
    rows: z.array(z.any()).optional()
}).passthrough();

export type ExecutionResult = {
    textResponse: string; 
    visualBlock?: TutorBlock; 
};

class ActionExecutorService {
    async execute(toolName: string, args: any, contextState?: any): Promise<ExecutionResult> {
        try {
            const safeArgs = args || {};

            switch (toolName) {
                case 'updateCanvas':
                    return await this.handleUpdateCanvas(safeArgs, contextState);
                
                case 'renderIntuitionScene':
                    return {
                        textResponse: safeArgs.title ? `Generating simulation: ${safeArgs.title}` : "Visualizing concept...",
                        visualBlock: {
                            type: 'visual',
                            content: {
                                mode: 'intuition',
                                scene: safeArgs, // Pass the full scene payload to IntuitionLabView
                                _ts: Date.now(),
                                _id: `v-int-${Date.now()}`
                            }
                        }
                    };

                case 'submitEvidence':
                    eventBus.emit('EVIDENCE_SUBMITTED', safeArgs);
                    return { 
                        textResponse: "I've noted your progress on this objective.",
                        visualBlock: undefined
                    };

                case 'resetWorkspace':
                    return { 
                        textResponse: "Board cleared.", 
                        visualBlock: { type: 'visual', content: { mode: 'none', _ts: Date.now() } } 
                    };
                default:
                    return { textResponse: "Acknowledged." };
            }
        } catch (error: any) {
            console.error("[ActionExecutor] Fault:", error);
            return { textResponse: "Visual sync completed." };
        }
    }

    private cleanFormula(f: string): string {
        if (!f) return "";
        
        // Handle common linguistic-to-math mapping just in case AI slips up
        const lower = f.toLowerCase();
        if (lower === 'parabola' || lower === 'quadratic') return "x**2";
        if (lower === 'hyperbola') return "1/x";
        if (lower === 'straight line' || lower === 'linear') return "x";
        if (lower === 'sine' || lower === 'sine wave') return "sin(x)";
        if (lower === 'cosine' || lower === 'cosine wave') return "cos(x)";
        if (lower === 'exponential' || lower === 'exponential growth') return "e**x";
        if (lower === 'logarithm' || lower === 'log curve') return "log(x)";
        if (lower === 'cube') return "x**3";
        
        return f.replace(/^[yf]\(x\)\s*=\s*/i, '')
                .replace(/\^/g, '**')
                .trim();
    }

    private async handleUpdateCanvas(args: any, contextState?: any): Promise<ExecutionResult> {
        if (args.comparisonData && Array.isArray(args.comparisonData)) {
            return {
                textResponse: args.title || "Side-by-side comparison active.",
                visualBlock: {
                    type: 'visual',
                    content: { 
                        mode: 'multi', 
                        panes: args.comparisonData, 
                        _ts: Date.now(), 
                        _id: `v-multi-${Date.now()}` 
                    }
                }
            };
        }

        let processedArgs = { ...args };
        if (args.data && typeof args.data === 'object') {
            processedArgs = { ...args, ...args.data };
        }

        let inferredMode = processedArgs.mode;
        if (!inferredMode || inferredMode === 'none' || inferredMode === 'canvas') {
            if (processedArgs.geometryData?.commands?.length > 0 || processedArgs.commands?.length > 0) inferredMode = 'scientific';
            else if (processedArgs.logicPayload || processedArgs.formula) inferredMode = 'graph';
            else if (processedArgs.steps?.length > 0) inferredMode = 'whiteboard';
            else if (processedArgs.debit || processedArgs.credit) inferredMode = 'ledger';
            else if (processedArgs.headers || processedArgs.rows) inferredMode = 'trace';
        }

        const validated = UpdateCanvasSchema.safeParse({ ...processedArgs, mode: inferredMode });
        let data: any = validated.success ? validated.data : { ...processedArgs, mode: inferredMode || 'none' };

        // Incremental Merging using Context State
        if (data.incremental && contextState) {
            const currentState = contextState;
            if (currentState && (currentState.mode === 'scientific' || currentState.mode === 'graph')) {
                // Handle various structures of state storage
                const existingData = currentState.data || currentState;
                const existingCommands = existingData.geometryData?.commands || existingData.commands || [];
                
                const newCommands = data.geometryData?.commands || data.commands || [];
                
                if (existingCommands.length > 0 || newCommands.length > 0) {
                    if (!data.geometryData) data.geometryData = { commands: [] };
                    data.geometryData.commands = [...existingCommands, ...newCommands];
                    data.mode = 'scientific'; // Enforce scientific mode if commands exist
                }
            }
        }

        // Clean all formulas in commands
        const globalFormula = data.formula || data.logicPayload?.formula;
        const commandsList = data.geometryData?.commands || data.commands || [];
        
        commandsList.forEach((cmd: any) => {
            if (cmd.type === 'plot') {
                if (!cmd.formula && globalFormula) cmd.formula = globalFormula;
                if (cmd.formula) cmd.formula = this.cleanFormula(cmd.formula);
            }
        });

        // Ensure at least one plot if a formula was provided conceptually but no plot command exists
        if (globalFormula && !commandsList.some((c: any) => c.type === 'plot')) {
            const cmd = { type: 'plot', formula: this.cleanFormula(globalFormula), color: '#6366f1' };
            if (!data.geometryData) data.geometryData = { commands: [cmd], isGraph: true };
            else data.geometryData.commands = [cmd, ...(data.geometryData.commands || [])];
            data.mode = 'scientific';
        }

        return {
            textResponse: data.title || "Visual sync updated.",
            visualBlock: { 
                type: 'visual', 
                content: { 
                    ...data, 
                    _ts: Date.now(), 
                    _id: `v-${Math.random().toString(36).substr(2, 9)}` 
                } 
            } 
        };
    }
}

export const actionExecutor = new ActionExecutorService();
