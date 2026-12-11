/**
 * Router Agent
 * 
 * Purpose: Triage student input to the correct specialist agent
 * Cost: ~500 tokens/turn
 * 
 * Receives minimal context:
 * - Student message
 * - Current objective (name + ID only)
 * - Mastery state
 * 
 * Returns: Routing decision (no tools)
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { Type } from '../core/ai/schemaType';

export enum AgentType {
    PEDAGOGICAL = "PEDAGOGICAL",
    EVIDENCE_ASSESSOR = "EVIDENCE_ASSESSOR",
    CANVAS_SPECIALIST = "CANVAS_SPECIALIST",
    MISCONCEPTION_DETECTOR = "MISCONCEPTION_DETECTOR",
    QUIZ_GRADER = "QUIZ_GRADER",
    LAB_ANALYST = "LAB_ANALYST",
    UNKNOWN = "UNKNOWN"
}

export interface RoutingDecision extends AgentOutput {
    agentType: AgentType;
    reasoning: string;
}

const ROUTING_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        agentType: {
            type: Type.STRING,
            enum: Object.values(AgentType),
            description: "The specialized agent that should handle this request"
        },
        reasoning: {
            type: Type.STRING,
            description: "Why this agent was selected"
        },
        confidence: {
            type: Type.NUMBER,
            description: "Confidence in this routing decision (0.0-1.0)"
        }
    },
    required: ["agentType", "reasoning", "confidence"]
};

export class RouterAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "RouterAgent");
    }

    protected systemPrompt(): string {
        return `You are a router that triages student educational input to the correct specialist agent.

Your ONLY job is to classify the student's intent and route to the appropriate agent.

ROUTING RULES:

1. PEDAGOGICAL_AGENT: Route if student asks:
   - "Explain [concept]"
   - Questions about objectives
   - Wants to learn something
   - Confused about topic
   → Purpose: Teaching and clarification

2. EVIDENCE_ASSESSOR: Route if student has ANSWERED explicitly:
   - "Is my answer correct?"
   - Provides response to a question
   - Shows work/solution
   → Purpose: Objective grading

3. CANVAS_SPECIALIST: Route if student asks:
   - "Draw/graph/sketch [something]"
   - Wants to visualize
   - Requests geometric/visual representation
   → Purpose: Visual generation

4. MISCONCEPTION_DETECTOR: Route if student shows:
   - Incorrect understanding
   - Wrong answer patterns
   - Conceptual confusion
   → Purpose: Identify and remediate misconceptions

5. QUIZ_GRADER: Route if:
   - Student completing a quiz
   - Multiple-choice answers provided
   - Quiz submission format detected
   → Purpose: Score quiz against rubric

6. LAB_ANALYST: Route if student:
   - Submits lab reflection
   - Writes intuition insights
   - Reflects on experiment
   → Purpose: Evaluate reflection quality

CONFIDENCE GUIDELINES:
- 0.9-1.0: Crystal clear intent
- 0.7-0.9: Clear with minor ambiguity
- 0.5-0.7: Ambiguous (could be 2+ agent types)
- <0.5: Unclear intent

If unclear, default to PEDAGOGICAL (safest).`;
    }

    protected allowedTools(): string[] {
        // Router has no tools - it only classifies
        return [];
    }

    protected validate(input: AgentContext): boolean {
        // Router always validates - any input is routeable
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<RoutingDecision> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                agentType: AgentType.UNKNOWN,
                reasoning: "Empty input - cannot route",
                error: "Invalid input"
            };
        }

        try {
            // Build minimal context for routing decision
            const objectiveInfo = context.studentContext?.topicId || context.studentContext?.currentObjective || 'unknown';
            const masteryInfo = context.studentContext?.masteryLevel || 'unknown';

            const prompt = `Student Input: "${context.studentInput}"

Current Context:
- Topic/Objective: ${objectiveInfo}
- Mastery Level: ${masteryInfo}

Route this to the appropriate specialist agent.`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, ROUTING_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || !parsed.agentType) {
                return {
                    success: false,
                    confidence: 0,
                    agentType: AgentType.PEDAGOGICAL,
                    reasoning: "Parsing failed, defaulting to PEDAGOGICAL",
                    error: "JSON parse error"
                };
            }

            return {
                success: true,
                confidence: parsed.confidence || 0.7,
                agentType: parsed.agentType as AgentType,
                reasoning: parsed.reasoning,
                messageContent: undefined,
                blocks: undefined
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                agentType: AgentType.PEDAGOGICAL,
                reasoning: "Router failed, defaulting to PEDAGOGICAL",
                error: error.message
            };
        }
    }
}
