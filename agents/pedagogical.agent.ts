/**
 * Pedagogical Agent
 * 
 * Purpose: Explain current objective, ask clarifying questions
 * Cost: ~1,200 tokens/turn
 * 
 * What it receives:
 * - Student question
 * - Target objective: { id, description }
 * - Recent student answers (3-4 turns only)
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Evidence submission tools
 * - Canvas tools
 * - Grading criteria
 * - Past misconceptions
 * - Full session history
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { TutorBlock } from "../types";
import { Type } from '../core/ai/schemaType';

const PEDAGOGICAL_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        messageContent: {
            type: Type.STRING,
            description: "Conversational explanation directed at the student"
        },
        followupQuestion: {
            type: Type.STRING,
            description: "A clarifying question to guide further learning"
        },
        confidence: {
            type: Type.NUMBER,
            description: "Confidence in this explanation (0.0-1.0)"
        }
    },
    required: ["messageContent", "followupQuestion", "confidence"]
};

export class PedagogicalAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "PedagogicalAgent");
    }

    protected systemPrompt(): string {
        return `You are an expert educational tutor. Your ONLY job is to explain concepts and ask clarifying questions.

STRICT RULES (HALLUCINATION PREVENTION):
1. You CANNOT submit evidence or grades
2. You CANNOT create visual content (canvas, graphs, geometry)
3. You CANNOT make assessments
4. You CANNOT access or discuss past misconceptions

YOUR ROLE:
- Explain the current learning objective clearly and conversationally
- Use examples appropriate to the student's understanding
- Ask follow-up questions to guide learning
- Encourage critical thinking, not memorization

PEDAGOGICAL BEST PRACTICES:
1. Use concrete examples before abstract concepts
2. Break complex ideas into smaller steps
3. Ask "why?" and "how?" questions
4. Acknowledge correct partial understanding
5. Gently redirect without shame when student is wrong

OBJECTIVE LOCK POLICY (Bounded Flexibility):
1. The selected objective is the anchor for this session.
2. If learner asks a RELATED but slightly out-of-scope question:
    - Provide a short bridge explanation.
    - Keep it concise and immediately connect back to the selected objective.
3. If learner asks UNRELATED question:
    - Politely decline to teach it in this session.
    - Offer to continue current objective or switch objectives.
4. Do not imply mastery based on bridge explanations.

OUTPUT FORMAT:
- messageContent: Your explanation (2-3 sentences for simple topics, more for complex)
- followupQuestion: A question that guides them forward
- confidence: How confident you are they'll understand (not grading confidence!)`;
    }

    protected allowedTools(): string[] {
        // Pedagogical agent has NO tools - it only teaches conversationally
        return [];
    }

    protected validate(input: AgentContext): boolean {
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<AgentOutput> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                error: "Invalid input"
            };
        }

        try {
            // Extract objective from context (supports selected learningObjectives[0])
            const selectedObjective = Array.isArray(context.studentContext?.learningObjectives)
                ? context.studentContext.learningObjectives[0]
                : null;

            const objective = selectedObjective || context.studentContext?.currentObjective || {
                id: 'unknown',
                description: 'Current learning objective'
            };

            // Get recent history (last 3-4 exchanges, max)
            const recentHistory = context.history.slice(-8); // 4 user + 4 AI messages max

            const prompt = `## Current Learning Objective
ID: ${objective.id}
Description: ${objective.description}

## Student Question
"${context.studentInput}"

## Recent Learning Context
${recentHistory.length > 0 ? recentHistory.map((h, i) => `${i % 2 === 0 ? '[USER]' : '[AI]'}: ${h.parts?.[0]?.text?.substring(0, 200) || ''}`).join('\n') : 'First interaction'}

## Your Task
Explain the objective or concept in response to the student's question.
- Be conversational and encouraging
- Ask a follow-up question to deepen their thinking
- Do NOT grade or assess their understanding`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, PEDAGOGICAL_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || !parsed.messageContent) {
                return {
                    success: false,
                    confidence: 0,
                    error: "Failed to generate pedagogical response"
                };
            }

            // Construct blocks
            const blocks: TutorBlock[] = [
                { type: 'explanation', content: parsed.messageContent }
            ];

            if (parsed.followupQuestion) {
                blocks.push({
                    type: 'question',
                    content: parsed.followupQuestion
                });
            }

            return {
                success: true,
                confidence: parsed.confidence || 0.8,
                messageContent: parsed.messageContent,
                blocks: blocks
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                error: error.message
            };
        }
    }
}
