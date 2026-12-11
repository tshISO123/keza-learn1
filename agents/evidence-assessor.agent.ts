/**
 * Evidence Assessor Agent
 * 
 * Purpose: Grade objectively if student demonstrated objective
 * Cost: ~800 tokens/turn
 * 
 * What it receives:
 * - Student response
 * - Objective criteria + rubric
 * - Past high-confidence evidence
 * - Objective status
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Teaching prompts
 * - Canvas rules
 * - Student preferences
 * - Full history
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { Type } from '../core/ai/schemaType';

export interface EvidenceAssessment extends AgentOutput {
    decision: "EVIDENCE_VALID" | "EVIDENCE_WEAK" | "NOT_EVIDENCE";
    objectiveId: string;
    evidenceType?: string;
}

const EVIDENCE_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        decision: {
            type: Type.STRING,
            enum: ["EVIDENCE_VALID", "EVIDENCE_WEAK", "NOT_EVIDENCE"],
            description: "Did student demonstrate objective achievement?"
        },
        confidence: {
            type: Type.NUMBER,
            description: "How confident are we in this grading decision (0.0-1.0)"
        },
        reasoning: {
            type: Type.STRING,
            description: "Why this decision was made (reference rubric)"
        },
        evidenceType: {
            type: Type.STRING,
            description: "Type of evidence: explanation, problem_solving, application, etc."
        }
    },
    required: ["decision", "confidence", "reasoning"]
};

export class EvidenceAssessorAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "EvidenceAssessorAgent");
    }

    protected systemPrompt(): string {
        return `You are a strict, objective educational grader. Your ONLY job is to assess if a student demonstrated understanding of a learning objective.

STRICT GRADING RULES:
1. Base assessment ONLY on student's explicit statements and demonstrations
2. Do NOT give credit for:
   - Teaching they received (credit ONLY what they showed they understood)
   - Partial or incomplete answers
   - Parroting the tutor
   - Guessing
3. Be consistent with the rubric provided

DECISION LEVELS:
- EVIDENCE_VALID (0.9+ confidence): Student clearly demonstrates objective
  Example: "sin = opposite/hyp" with correct definition and example
- EVIDENCE_WEAK (0.5-0.8): Partial understanding but not conclusive
  Example: "sin... it's like a ratio" (vague but directional)
- NOT_EVIDENCE (<0.5): No clear demonstration
  Example: Incorrect answer, no reasoning, off-topic

IMPORTANT:
- You CANNOT teach or explain
- You CANNOT recommend next steps
- You CANNOT see visualization tools
- You ONLY grade against the rubric provided`;
    }

    protected allowedTools(): string[] {
        // Evidence Assessor has NO tools - it only grades
        return [];
    }

    protected validate(input: AgentContext): boolean {
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<EvidenceAssessment> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                decision: "NOT_EVIDENCE",
                objectiveId: context.studentContext?.currentObjective?.id || 'unknown',
                error: "Invalid input"
            };
        }

        try {
            const objective = context.studentContext?.currentObjective || {
                id: 'unknown',
                description: 'Unknown objective',
                rubric: 'Evaluate based on correctness and clarity'
            };

            const prompt = `## Learning Objective (Grade Against This)
ID: ${objective.id}
Description: ${objective.description}
Rubric: ${objective.rubric || 'Student must demonstrate concept understanding with correct reasoning'}
Bloom Level: ${objective.bloomLevel || 'Understand'}

## Student Response
"${context.studentInput}"

## Grading Criteria
For EVIDENCE_VALID: Student must show clear, correct understanding
For EVIDENCE_WEAK: Student shows some understanding but incomplete
For NOT_EVIDENCE: No clear demonstration of objective

## Your Task
Assess whether the student response constitutes valid evidence of achieving the objective.
- Grade STRICTLY against the rubric
- Do NOT consider effort or improvement, only demonstration
- Be specific about what evidence you see (or don't see)`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, EVIDENCE_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || !parsed.decision) {
                return {
                    success: false,
                    confidence: 0,
                    decision: "NOT_EVIDENCE",
                    objectiveId: objective.id,
                    error: "Failed to assess evidence"
                };
            }

            return {
                success: true,
                confidence: parsed.confidence || 0.7,
                decision: parsed.decision as "EVIDENCE_VALID" | "EVIDENCE_WEAK" | "NOT_EVIDENCE",
                objectiveId: objective.id,
                evidenceType: parsed.evidenceType,
                messageContent: parsed.reasoning
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                decision: "NOT_EVIDENCE",
                objectiveId: context.studentContext?.currentObjective?.id || 'unknown',
                error: error.message
            };
        }
    }
}
