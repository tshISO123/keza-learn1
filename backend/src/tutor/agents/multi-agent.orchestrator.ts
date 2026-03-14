/**
 * Multi-Agent Orchestrator
 * 
 * Central coordinator that:
 * 1. Routes incoming requests to specialized agents
 * 2. Executes the appropriate agent
 * 3. Returns unified output to TutorAgent
 * 
 * This preserves TutorAgent's external interface while using specialized agents internally.
 */

import { IAiService } from "../../../core/interfaces";
import { ActionProposal } from "../../../core/intelligence/PolicyEngine";
import { TutorBlock } from "../../../../types";
import { RouterAgent, AgentType } from "./router.agent";
import { PedagogicalAgent } from "./pedagogical.agent";
import { EvidenceAssessorAgent } from "./evidence-assessor.agent";
import { CanvasSpecialistAgent } from "./canvas-specialist.agent";
import { MisconceptionDetectorAgent } from "./misconception-detector.agent";
import { QuizGraderAgent } from "./quiz-grader.agent";
import { LabReflectionAnalystAgent } from "./lab-analyst.agent";
import { Content } from "@google/genai";

export interface OrchestratorOutput {
    proposals: ActionProposal[];
    metadata: {
        agentUsed: string;
        confidence: number;
    };
}

export class MultiAgentOrchestrator {
    private router: RouterAgent;
    private pedagogical: PedagogicalAgent;
    private evidenceAssessor: EvidenceAssessorAgent;
    private canvasSpecialist: CanvasSpecialistAgent;
    private misconceptionDetector: MisconceptionDetectorAgent;
    private quizGrader: QuizGraderAgent;
    private labAnalyst: LabReflectionAnalystAgent;

    constructor(aiService: IAiService) {
        this.router = new RouterAgent(aiService);
        this.pedagogical = new PedagogicalAgent(aiService);
        this.evidenceAssessor = new EvidenceAssessorAgent(aiService);
        this.canvasSpecialist = new CanvasSpecialistAgent(aiService);
        this.misconceptionDetector = new MisconceptionDetectorAgent(aiService);
        this.quizGrader = new QuizGraderAgent(aiService);
        this.labAnalyst = new LabReflectionAnalystAgent(aiService);
    }

    /**
     * Main entry point
     * Routes student input to appropriate agent and returns proposals
     */
    public async process(
        studentInput: string,
        history: Content[],
        studentContext: any,
        currentCanvas?: any,
        mediaBase64?: string
    ): Promise<OrchestratorOutput> {
        try {
            // Step 1: Route to appropriate agent
            const routingDecision = await this.router.execute({
                studentInput,
                history,
                studentContext,
                currentCanvas,
                mediaBase64
            });

            if (!routingDecision.success) {
                // If routing fails, default to pedagogical
                console.warn("[Orchestrator] Routing failed, defaulting to PEDAGOGICAL");
                return await this.executeAgent(
                    AgentType.PEDAGOGICAL,
                    studentInput,
                    history,
                    studentContext,
                    currentCanvas,
                    mediaBase64
                );
            }

            // Step 2: Execute the routed agent
            const agentType = (routingDecision as any).agentType as AgentType;
            return await this.executeAgent(agentType, studentInput, history, studentContext, currentCanvas, mediaBase64, routingDecision.confidence);
        } catch (error: any) {
            console.error("[Orchestrator] Fatal error:", error);
            // Fallback: return pedagogical response
            return {
                proposals: [{
                    strategy: "Fallback",
                    reasoning: "Orchestrator error, defaulting to pedagogical",
                    confidence: 0.5,
                    messageContent: "I'm having a moment to collect my thoughts. Could you ask that again?"
                }],
                metadata: { agentUsed: "Fallback", confidence: 0 }
            };
        }
    }

    /**
     * Execute the appropriate agent based on routing decision
     */
    private async executeAgent(
        agentType: AgentType,
        studentInput: string,
        history: Content[],
        studentContext: any,
        currentCanvas?: any,
        mediaBase64?: string,
        routingConfidence: number = 1
    ): Promise<OrchestratorOutput> {
        const context = { studentInput, history, studentContext, currentCanvas, mediaBase64 };

        try {
            switch (agentType) {
                case AgentType.PEDAGOGICAL:
                    return await this.executePedagogical(context);

                case AgentType.EVIDENCE_ASSESSOR:
                    return await this.executeEvidenceAssessor(context);

                case AgentType.CANVAS_SPECIALIST:
                    return await this.executeCanvasSpecialist(context);

                case AgentType.MISCONCEPTION_DETECTOR:
                    return await this.executeMisconceptionDetector(context);

                case AgentType.QUIZ_GRADER:
                    return await this.executeQuizGrader(context);

                case AgentType.LAB_ANALYST:
                    return await this.executeLabAnalyst(context);

                default:
                    return await this.executePedagogical(context);
            }
        } catch (error: any) {
            console.error(`[Orchestrator] Agent execution failed:`, error);
            // Fallback to pedagogical
            return {
                proposals: [{
                    strategy: "Fallback",
                    reasoning: "Agent error, defaulting to explanation",
                    confidence: 0.3,
                    messageContent: "Let me think about that differently. What aspect would you like to explore?"
                }],
                metadata: { agentUsed: "Fallback", confidence: 0 }
            };
        }
    }

    private async executePedagogical(context: any): Promise<OrchestratorOutput> {
        const result = await this.pedagogical.execute(context);
        return {
            proposals: [{
                strategy: "Teaching",
                reasoning: "Explaining the concept",
                confidence: result.confidence,
                messageContent: result.messageContent || "",
                subgoals: [],
                toolRequests: []
            }],
            metadata: { agentUsed: "PedagogicalAgent", confidence: result.confidence }
        };
    }

    private async executeEvidenceAssessor(context: any): Promise<OrchestratorOutput> {
        const result = await this.evidenceAssessor.execute(context);
        const assessment = result as any;
        
        // Convert evidence assessment to action proposal
        let messageContent = "";
        if (assessment.decision === "EVIDENCE_VALID") {
            messageContent = `Great work! You've demonstrated understanding of ${assessment.objectiveId}.`;
        } else if (assessment.decision === "EVIDENCE_WEAK") {
            messageContent = `You're on the right track, but let's refine your understanding a bit more.`;
        } else {
            messageContent = `Let me help clarify this concept. What part feels unclear?`;
        }

        return {
            proposals: [{
                strategy: "Assessment",
                reasoning: assessment.messageContent || "",
                confidence: result.confidence,
                messageContent: messageContent,
                subgoals: [],
                toolRequests: []
            }],
            metadata: { agentUsed: "EvidenceAssessorAgent", confidence: result.confidence }
        };
    }

    private async executeCanvasSpecialist(context: any): Promise<OrchestratorOutput> {
        const result = await this.canvasSpecialist.execute(context);
        
        return {
            proposals: [{
                strategy: "Visualization",
                reasoning: "Generating visual representation",
                confidence: result.confidence,
                messageContent: result.messageContent || "Let me visualize that for you.",
                subgoals: [],
                toolRequests: result.toolRequests || []
            }],
            metadata: { agentUsed: "CanvasSpecialistAgent", confidence: result.confidence }
        };
    }

    private async executeMisconceptionDetector(context: any): Promise<OrchestratorOutput> {
        const result = await this.misconceptionDetector.execute(context);
        const detection = result as any;

        // If misconception detected, route back to pedagogical with remediation
        let messageContent = "";
        if (detection.likelihood > 0.7) {
            messageContent = `I notice a pattern in your thinking: "${detection.definition}". Let me help with that. ${detection.remedialStrategy || ""}`;
        } else {
            messageContent = "Let's take another approach to this concept.";
        }

        return {
            proposals: [{
                strategy: "MisconceptionRemediation",
                reasoning: `Detected misconception with ${(detection.likelihood * 100).toFixed(0)}% likelihood`,
                confidence: result.confidence,
                messageContent: messageContent,
                subgoals: [],
                toolRequests: []
            }],
            metadata: { agentUsed: "MisconceptionDetectorAgent", confidence: result.confidence }
        };
    }

    private async executeQuizGrader(context: any): Promise<OrchestratorOutput> {
        const result = await this.quizGrader.execute(context);
        const grading = result as any;

        return {
            proposals: [{
                strategy: "QuizGrading",
                reasoning: grading.reasoning,
                confidence: result.confidence,
                messageContent: `Quiz scored: ${grading.score}%. Objectives achieved: ${grading.achievedObjectiveIds.join(", ") || "Keep practicing!"}`,
                subgoals: [],
                toolRequests: []
            }],
            metadata: { agentUsed: "QuizGraderAgent", confidence: result.confidence }
        };
    }

    private async executeLabAnalyst(context: any): Promise<OrchestratorOutput> {
        const result = await this.labAnalyst.execute(context);
        const analysis = result as any;

        const feedbackMap = {
            deep: "Excellent! You've demonstrated deep understanding and connected the concepts.",
            moderate: "Good insights! You're recognizing relationships between concepts.",
            surface: "You made good observations. Let's dig deeper into the why behind them.",
            minimal: "Consider reflecting on what you noticed and why it happened."
        };

        const messageContent = feedbackMap[analysis.insightLevel] || "";

        return {
            proposals: [{
                strategy: "ReflectionAnalysis",
                reasoning: `Analysis: ${analysis.evidence}`,
                confidence: result.confidence,
                messageContent: messageContent,
                subgoals: [],
                toolRequests: []
            }],
            metadata: { agentUsed: "LabReflectionAnalystAgent", confidence: result.confidence }
        };
    }
}
