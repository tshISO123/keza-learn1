/**
 * Quiz Grader Agent
 * 
 * Purpose: Score quiz, determine achieved objectives
 * Cost: ~500 tokens
 * 
 * What it receives:
 * - Quiz response
 * - Answer key + rubric
 * - Learning objectives for this quiz
 * - Mastery thresholds
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Teaching prompts
 * - Tutor history
 * - Canvas commands
 * - Misconceptions
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { Type } from '../core/ai/schemaType';

export interface QuizGradingResult extends AgentOutput {
    score: number; // 0-100
    achievedObjectiveIds: string[];
    reasoning: string;
}

const QUIZ_GRADING_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        score: {
            type: Type.NUMBER,
            description: "Score as percentage (0-100)"
        },
        achievedObjectiveIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "IDs of objectives student demonstrated mastery of"
        },
        reasoning: {
            type: Type.STRING,
            description: "Explanation of grading"
        },
        confidence: {
            type: Type.NUMBER,
            description: "Confidence in this grading (0.0-1.0)"
        }
    },
    required: ["score", "achievedObjectiveIds", "reasoning", "confidence"]
};

export class QuizGraderAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "QuizGraderAgent");
    }

    protected systemPrompt(): string {
        return `You are a strict, objective quiz grader. Your ONLY job is to score quizzes and identify achieved objectives.

GRADING PRINCIPLES:
1. Grade ONLY against the answer key provided
2. Score fairly but strictly
3. Award partial credit only if rubric allows
4. Do NOT consider student effort, only correctness

OBJECTIVE ACHIEVEMENT:
- Student achieves objective if:
  - Answered ≥70% of related questions correct, OR
  - Demonstrated clear understanding (per rubric)
- Are they "ready for next level" or "needs remediation"?

SCORE DETERMINATION:
- Count correct answers
- Apply rubric weights
- Calculate percentage
- Map to mastery level

OUTPUT:
- score: 0-100 numeric score
- achievedObjectiveIds: Which learning objectives were mastered
- reasoning: Why this score and which objectives achieved

IMPORTANT:
- Do NOT teach or explain answers
- Do NOT create lesson plans
- Do NOT assess soft skills`;
    }

    protected allowedTools(): string[] {
        // Quiz Grader has NO tools
        return [];
    }

    protected validate(input: AgentContext): boolean {
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<QuizGradingResult> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                score: 0,
                achievedObjectiveIds: [],
                reasoning: "Invalid input",
                error: "Invalid input"
            };
        }

        try {
            const quiz = context.studentContext?.quiz || {};
            const objectives = context.studentContext?.objectives || [];

            const prompt = `## Quiz Information
Title: ${quiz.title || 'Quiz'}
Answer Key: ${JSON.stringify(quiz.answerKey || {})}
Rubric: ${JSON.stringify(quiz.rubric || 'Standard grading: 1 point per correct answer')}

## Related Learning Objectives
${objectives.map((o: any) => `- [${o.id}] ${o.description}`).join('\n')}

## Student Responses
${context.studentInput}

## Your Task
1. Score the quiz against the answer key (strict grading)
2. Identify which objectives were achieved (≥70% on related questions)
3. Provide reasoning for your scoring

Mastery Threshold: 70% for objective achievement`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, QUIZ_GRADING_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || parsed.score === undefined) {
                return {
                    success: false,
                    confidence: 0,
                    score: 0,
                    achievedObjectiveIds: [],
                    reasoning: "Failed to grade quiz",
                    error: "Grading failed"
                };
            }

            return {
                success: true,
                confidence: parsed.confidence || 0.8,
                score: Math.max(0, Math.min(100, parsed.score)),
                achievedObjectiveIds: parsed.achievedObjectiveIds || [],
                reasoning: parsed.reasoning,
                messageContent: `Quiz scored: ${parsed.score}%`
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                score: 0,
                achievedObjectiveIds: [],
                reasoning: error.message,
                error: error.message
            };
        }
    }
}
