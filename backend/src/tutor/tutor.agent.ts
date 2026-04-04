
import { Content, GenerateContentResponse } from "@google/genai";
import { IAiService, IActionExecutor } from "../../../core/interfaces";
import { TutorMessage, TutorBlock, CanvasState } from "../../../types";
import { eventBus } from "../../../core/events/bus";
import { cleanAndParseJSON } from "../../../services/ai/utils";
import { SubjectConfig, ACTION_PROPOSAL_SCHEMA } from "../../../registry/index";
import { policyEngine, ActionProposal } from "../../../core/intelligence/PolicyEngine";
import { api } from "../../../services/api";
import { z } from "zod";
import { SessionDataCollector, CollectedSessionData } from "./session-data-collector";
import { AssessmentAgent, AssessmentResult } from "./agents/assessment.agent";
import { MultiAgentOrchestrator } from "./agents/multi-agent.orchestrator";

// Visual Security Guardrail Schema
const VisualSchema = z.object({
    mode: z.enum(['whiteboard', 'graph', 'ledger', 'trace', 'geometry', 'none', 'multi']),
    data: z.any()
});

export class TutorAgent {
    private history: Content[] = [];
    private messages: TutorMessage[] = [];
    private aiService: IAiService;
    private executor: IActionExecutor;
    private sessionId: string;
    private subjectConfig: SubjectConfig;
    private studentContext: any;
    private currentCanvas: CanvasState = { mode: 'none', data: {} };
    private currentTurnId: string | null = null;
    
    // NEW: Hardcoded data collection during session
    private dataCollector: SessionDataCollector;
    private assessmentAgent: AssessmentAgent;
    
    // NEW: Multi-agent orchestrator for intelligent routing
    private orchestrator: MultiAgentOrchestrator;
    
    constructor(
        config: { 
            ai: IAiService; 
            executor: IActionExecutor; 
            context: any; 
            sessionId: string;
            config: SubjectConfig;
            initialCanvasState?: CanvasState;
        }, 
        initialMessages: TutorMessage[] = []
    ) {
        this.aiService = config.ai;
        this.executor = config.executor;
        this.messages = initialMessages;
        this.sessionId = config.sessionId;
        this.subjectConfig = config.config;
        this.studentContext = config.context;
        this.currentCanvas = config.initialCanvasState || { mode: 'none', data: {} };
        this.rebuildHistoryFromMessages(initialMessages);
        
        // NEW: Initialize hardcoded data collector
        this.dataCollector = new SessionDataCollector(
            config.sessionId,
            config.context?.studentId || 'anonymous',
            config.context?.topicId || 'general',
            config.context?.topicId || 'general',
            config.context?.topic || 'General'
        );
        
        // NEW: Initialize assessment agent for post-session evaluation
        this.assessmentAgent = new AssessmentAgent(config.ai);
        
        // NEW: Initialize multi-agent orchestrator
        this.orchestrator = new MultiAgentOrchestrator(config.ai);
    }

    private rebuildHistoryFromMessages(messages: TutorMessage[]) {
        this.history = messages
            .map(msg => {
                // FALLBACK: If main text is empty, try to construct it from blocks
                let contentText = msg.text || "";
                
                if (!contentText.trim() && msg.blocks && msg.blocks.length > 0) {
                    const explanations = msg.blocks
                        .filter(b => b.type === 'explanation' || b.type === 'question')
                        .map(b => b.content)
                        .join('\n');
                    contentText = explanations;
                }

                if (!contentText.trim() && msg.role === 'model') {
                    contentText = "[Visual/Action Performed]";
                }

                const parts: any[] = [{ text: contentText }];
                
                if (msg.role === 'user' && msg.image && msg.image.startsWith('data:')) {
                    try {
                        const [header, base64Data] = msg.image.split(',');
                        const mimeType = header.split(':')[1].split(';')[0];
                        if (base64Data && mimeType) {
                            parts.push({
                                inlineData: {
                                    mimeType,
                                    data: base64Data
                                }
                            });
                        }
                    } catch (e) {
                        console.warn("[TutorAgent] Failed to reconstruct image from history", e);
                    }
                }
                
                return {
                    role: msg.role === 'user' ? 'user' : 'model',
                    parts
                };
            })
            .filter(h => h.parts.some(p => p.text?.trim() || p.inlineData));
    }

    public setCanvasState(state: CanvasState) {
        this.currentCanvas = state;
    }

    private getToolDescriptions(): string {
        if (!this.subjectConfig.tools || this.subjectConfig.tools.length === 0) return "";
        
        return this.subjectConfig.tools.map(t => {
            if (!t || !t.name) return "";
            return `- Tool: "${t.name}"\n  Description: ${t.description || "No description provided."}\n  Parameters: ${JSON.stringify(t.parameters)}`;
        }).join('\n\n');
    }

    private buildLearningObjectiveContext(): string {
        const objectives = this.studentContext?.learningObjectives;
        if (!objectives) return "";

        if (Array.isArray(objectives) && objectives.length > 0) {
            // Grouped by module
            if (typeof objectives[0] === 'object' && (objectives[0] as any).objectives) {
                const moduleLines = objectives.map((entry: any) => {
                    const title = entry.moduleTitle || entry.moduleId || 'Module';
                    const list = Array.isArray(entry.objectives)
                        ? entry.objectives.map((o: string) => `  - ${o}`).join('\n')
                        : '';
                    return `- ${title}\n${list}`;
                }).join('\n');
                return moduleLines;
            }

            // Flat list of objective descriptions
            if (typeof objectives[0] === 'string') {
                return objectives.map((o: string) => `- ${o}`).join('\n');
            }

            if (typeof objectives[0] === 'object' && (objectives[0] as any).description) {
                return objectives.map((o: any) => `- [${o.id || 'unknown'}] ${o.description}`).join('\n');
            }
        }

        return "";
    }

    private getSelectedObjectiveSummary(): { id: string; description: string; bloomLevel?: string } | null {
        const objectives = this.studentContext?.learningObjectives;
        if (!Array.isArray(objectives) || objectives.length === 0) return null;

        const first = objectives[0] as any;
        if (first && typeof first === 'object' && first.description) {
            return {
                id: first.id || 'unknown',
                description: first.description,
                bloomLevel: first.bloomLevel
            };
        }

        if (typeof first === 'string') {
            return {
                id: 'unknown',
                description: first
            };
        }

        return null;
    }

    public getSessionId() { return this.sessionId; }

    private async callAiWithRetry(contents: Content[], retries = 3, initialDelay = 2000): Promise<GenerateContentResponse> {
        let lastError: any;
        
        const toolPrompt = this.getToolDescriptions();
        const objectiveContext = this.buildLearningObjectiveContext();
        const selectedObjective = this.getSelectedObjectiveSummary();
        const topicId = this.studentContext?.topicId || this.studentContext?.topic;
        const objectiveInstruction = objectiveContext
            ? `\n\n# LEARNING OBJECTIVES (Teacher Blueprint)\n${objectiveContext}\n\n- Primary rule: stay anchored to the currently selected objective for this session.\n- If the learner asks something related but outside exact scope, you may give a SHORT bridge response (max 2 concise turns), then explicitly connect back to the selected objective.\n- If the learner asks something unrelated, do NOT teach it; politely redirect to the selected objective or ask them to start a new objective session.\n- Do NOT produce mastery/evidence claims from detours or bridge explanations.\n- End each bridge response with a return prompt tied to the selected objective.`
            : "";
        const selectedObjectiveInstruction = selectedObjective
            ? `\n\n# SELECTED OBJECTIVE (Session Lock)\n- Objective ID: ${selectedObjective.id}\n- Objective: ${selectedObjective.description}${selectedObjective.bloomLevel ? `\n- Bloom Level: ${selectedObjective.bloomLevel}` : ''}\n\n- Treat this as the single learning objective for this session.\n- Keep explanations and checks focused on this objective.`
            : "";
        const topicInstruction = topicId
            ? `\n\n# TOPIC ID\n${topicId}\n\n- Use this value as \"topicId\" when submitting evidence.`
            : "";

        const enhancedSystemInstruction = `${this.subjectConfig.systemInstruction}${selectedObjectiveInstruction}${objectiveInstruction}${topicInstruction}\n\n
# PLANNING PROTOCOL
Before generating a response, you MUST populate the 'subgoals' array in your output.
1. Break down the user's request into 3-5 logical steps.
2. Ensure each step is a concise action item.
3. Use this plan to structure your final messageContent.

# AVAILABLE TOOLS (Use in 'toolRequests')
${toolPrompt}

IMPORTANT: When using tools, 'parameters' must be a JSON string.`;

        for (let i = 0; i < retries; i++) {
            try {
                return await this.aiService.generateContent(
                    'gemini-3-flash-preview',
                    contents,
                    {
                        systemInstruction: enhancedSystemInstruction,
                        responseMimeType: "application/json",
                        responseSchema: ACTION_PROPOSAL_SCHEMA,
                        temperature: 0.7,
                        maxOutputTokens: 4096
                    }
                );
            } catch (error: any) {
                lastError = error;
                const errorStr = JSON.stringify(error);
                const isRateLimit = errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED');
                
                if (isRateLimit && i < retries - 1) {
                    const delay = initialDelay * Math.pow(2, i);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw error;
            }
        }
        throw lastError;
    }

    /**
     * Executes a turn. 
     * @param externalHistory - If provided, the agent rebuilds its memory from this array before generation. 
     * This allows the React Store to be the Single Source of Truth, preventing context loss on re-renders.
     */
    public async sendMessage(text: string, mediaBase64?: string, externalHistory?: TutorMessage[]) {
        const turnId = Math.random().toString(36).substring(7);
        this.currentTurnId = turnId;
        
        let useOptimisticInjection = true;

        // 1. SYNC STATE (The Fix for Context Loss)
        if (externalHistory && externalHistory.length > 0) {
            this.messages = externalHistory;
            this.rebuildHistoryFromMessages(externalHistory);
            
            // If the last message in history IS the user's text, don't inject it again.
            // The UI optimistic update likely already added it.
            const lastMsg = externalHistory[externalHistory.length - 1];
            if (lastMsg.role === 'user' && lastMsg.text === text) {
                useOptimisticInjection = false;
            }
        }

        // 2. OPTIMISTIC UPDATE (If not provided externally)
        if (useOptimisticInjection) {
            const userMsg: TutorMessage = {
                id: `user-${Date.now()}`,
                sender: 'user', role: 'user', text: text || "Input",
                blocks: [{ type: 'explanation', content: text || "Image Attached" }],
                timestamp: Date.now(),
                image: mediaBase64 && mediaBase64.startsWith('data:image') ? mediaBase64 : undefined
            };
            this.messages = [...this.messages, userMsg];
            // Also update history for the call
            this.history.push({ 
                role: 'user', 
                parts: [{ text: text }, ...(mediaBase64 ? [{ inlineData: { mimeType: 'image/jpeg', data: mediaBase64.split(',')[1] } }] : [])] 
            });
        }
        
        // NEW: Log student input to session data collector (hardcoded, no AI)
        this.dataCollector.logStudentResponse(text);
        
        // Notify UI we are processing
        eventBus.emit('VISUAL_UPDATE_REQUIRED', { messages: this.messages, sessionId: this.sessionId }, { status: 'thinking' });
        
        await this.systemCycle(text, turnId, mediaBase64, useOptimisticInjection);
    }

    private async systemCycle(userInput: string, turnId: string, mediaBase64?: string, injectUserMsg: boolean = true) {
        try {
            // STATE INJECTION
            let contextInjection = "";
            if (this.currentCanvas && this.currentCanvas.mode !== 'none') {
                const stateSnapshot = { 
                    mode: this.currentCanvas.mode,
                    data: (this.currentCanvas.data && this.currentCanvas.data.geometryData) 
                        ? { ...this.currentCanvas.data.geometryData } 
                        : (this.currentCanvas.data || {})
                };
                contextInjection = `\n\n[SYSTEM CONTEXT - CURRENT VISUAL STATE]:\n${JSON.stringify(stateSnapshot).substring(0, 1500)}`;
            }

            let contents: Content[];

            if (injectUserMsg) {
                 // Classic mode: History + New Message
                 const parts: any[] = [{ text: `[LEARNER]: ${userInput}${contextInjection}` }];
                 if (mediaBase64 && mediaBase64.startsWith('data:image')) {
                     parts.push({ inlineData: { mimeType: mediaBase64.split(';')[0].split(':')[1], data: mediaBase64.split(',')[1] } });
                 }
                 contents = [...this.history.slice(0, -1), { role: 'user', parts }]; // Slice -1 because sendMessage pushed it already if inject=true
            } else {
                 // Stateless mode: History ALREADY contains the user message at the end
                 // We just need to inject the system context into the last message
                 contents = [...this.history];
                 const lastIdx = contents.length - 1;
                 if (lastIdx >= 0 && contents[lastIdx].role === 'user') {
                     const lastParts = contents[lastIdx].parts;
                     if (lastParts[0] && lastParts[0].text) {
                         lastParts[0].text += contextInjection;
                     }
                 }
            }

            // NEW: Use multi-agent orchestrator instead of monolithic AI call
            const orchestratorResult = await this.orchestrator.process(
                userInput,
                contents,
                this.studentContext,
                this.currentCanvas,
                mediaBase64
            );

            if (this.currentTurnId !== turnId) return;

            // NEW: Log AI explanation to session data collector (hardcoded, no assessment)
            if (orchestratorResult.proposals.length > 0 && orchestratorResult.proposals[0].messageContent) {
                this.dataCollector.logAiExplanation(orchestratorResult.proposals[0].messageContent.substring(0, 1000));
            }

            let proposals: ActionProposal[] = orchestratorResult.proposals;

            if (proposals.length === 0) {
                proposals.push({
                    strategy: "Fallback",
                    reasoning: "Orchestrator error",
                    confidence: 1,
                    messageContent: "I'm having a little trouble thinking clearly right now. Could you rephrase that?"
                });
            }

            const decision = policyEngine.select(proposals, this.studentContext, this.messages);
            
            let finalMessageContent = decision.selectedAction.messageContent;
            let blocks = [...decision.blocks];
            let finalCanvasState: any = undefined;

            const requests = decision.selectedAction.toolRequests || 
                           (decision.selectedAction.toolRequest ? [decision.selectedAction.toolRequest] : []);

            for (const tool of requests) {
                let toolArgs = tool.parameters;
                if (typeof toolArgs === 'string') {
                    try { toolArgs = cleanAndParseJSON(toolArgs); } catch (e) { toolArgs = {}; }
                }

                if (tool.toolName === 'updateCanvas') {
                    const verification = VisualSchema.safeParse(toolArgs);
                    if (!verification.success) continue;
                }

                const result = await this.executor.execute(tool.toolName, toolArgs, this.currentCanvas);
                
                if (result.visualBlock) {
                    blocks.push(result.visualBlock);
                    finalCanvasState = { ...result.visualBlock.content, _ts: Date.now() };
                    this.currentCanvas = finalCanvasState;
                }
                
                if (tool.toolName === 'assessCompetency') {
                    eventBus.emit('COMPETENCY_UPDATED', { ...toolArgs, sessionId: this.sessionId });
                }
            }

            const aiMsg: TutorMessage = { 
                id: `ai-${Date.now()}`, 
                sender: 'ai', role: 'model', 
                text: finalMessageContent,
                blocks: blocks, 
                timestamp: Date.now()
            };

            this.messages = [...this.messages, aiMsg];
            
            // Sync internal history just in case
            this.history.push({ role: 'model', parts: [{ text: finalMessageContent }] });

            eventBus.emit('VISUAL_UPDATE_REQUIRED', { 
                messages: this.messages,
                sessionId: this.sessionId,
                canvasState: finalCanvasState || this.currentCanvas
            }, { status: 'idle' });

        } catch (error: any) {
            console.error("[TutorAgent] Critical Error:", error);
            if (this.currentTurnId === turnId) {
                eventBus.emit('SYSTEM_ERROR', { 
                    error: error.message, 
                    context: 'TUTOR_AGENT' 
                });
                eventBus.emit('VISUAL_UPDATE_REQUIRED', { sessionId: this.sessionId }, { status: 'error' });
            }
        }
    }

    public getState() { return { messages: this.messages, history: this.history }; }

    /**
     * NEW: End session and perform POST-SESSION assessment
     * Called ONCE when student exits the tutor
     * 
     * Returns:
     * - collectedData: Raw transcript and engagement metrics
     * - assessment: AI evaluation of objective achievement
     */
    public async endSession(objective?: { id: string; description: string; bloomLevel?: string }): Promise<{
        collectedData: CollectedSessionData;
        assessment: AssessmentResult | null;
    }> {
        // Record final engagement metrics
        const elapsedSeconds = (Date.now() - this.dataCollector['sessionStartTime']) / 1000;
        this.dataCollector.recordEngagement(
            Math.round(elapsedSeconds),
            this.messages.length > 0 ? Math.min(1, this.messages.length / 10) : 0
        );

        // Get collected data
        const collectedData = this.dataCollector.getCollectedData();

        // Perform assessment if objective provided
        let assessment: AssessmentResult | null = null;
        if (objective) {
            try {
                assessment = await this.assessmentAgent.assessSession(collectedData, objective);
            } catch (error) {
                console.error('[TutorAgent] Assessment failed:', error);
                // Return collected data even if assessment fails
            }
        }

        return { collectedData, assessment };
    }
}
