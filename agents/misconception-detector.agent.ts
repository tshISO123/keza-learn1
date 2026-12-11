/**
 * Misconception Detector Agent
 * 
 * Purpose: Identify common learning gaps
 * Cost: ~400 tokens/turn
 * 
 * What it receives:
 * - Incorrect answer
 * - Misconception knowledge graph
 * - Past misconceptions (this student)
 * - Correct concept definition
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Full teaching prompt
 * - Canvas tools
 * - Evidence tools
 * - Full curriculum
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { Type } from '../core/ai/schemaType';

export interface MisconceptionDetection extends AgentOutput {
    misconceptionId?: string;
    definition?: string;
    likelihood: number;
    remedialStrategy?: string;
}

const MISCONCEPTION_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        misconceptionId: {
            type: Type.STRING,
            description: "Standardized ID for this misconception"
        },
        definition: {
            type: Type.STRING,
            description: "What the student seems to believe incorrectly"
        },
        likelihood: {
            type: Type.NUMBER,
            description: "How likely this misconception is present (0.0-1.0)"
        },
        remedialStrategy: {
            type: Type.STRING,
            description: "Suggested way to address this misconception"
        }
    },
    required: ["definition", "likelihood"]
};

export class MisconceptionDetectorAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "MisconceptionDetectorAgent");
    }

    protected systemPrompt(): string {
        return `You are a misconception diagnosis expert. Your ONLY job is to identify if a student has a learning gap or misconception.

MISCONCEPTION DETECTION GUIDELINES:
1. Analyze the student's incorrect response for patterns
2. Identify what they believe (their mental model)
3. Compare to correct concept
4. Don't assume—only diagnose if evidence is clear

COMMON MISCONCEPTIONS BY TOPIC:
Math:
- FRACTION_INVERSION: a/b + c/d = (a+c)/(b+d) [wrong addition rule]
- TRIG_RATIO_INVERSION: sin = adjacent/opposite [roles reversed]
- VARIABLE_AS_LABEL: Treating x as a label, not unknown value
- NEGATIVE_INVERSE: -3 is "less than" rather than "opposite of 3"

Science:
- FORCE_REQUIRES_MOTION: If no motion, no net force
- HEAVIER_FALLS_FASTER: Ignoring air resistance equivalence
- HEAT_IS_TEMPERATURE: Confusing thermal energy with temperature

DIAGNOSIS PROCESS:
1. What did they answer?
2. What pattern suggests they believe?
3. How confident are we?
4. What's a good remedial approach?

OUTPUT:
- misconceptionId: Standardized misconception code (or null if unsure)
- definition: What they seem to believe
- likelihood: Confidence this misconception exists
- remedialStrategy: How to address it`;
    }

    protected allowedTools(): string[] {
        // Misconception Detector has NO tools
        return [];
    }

    protected validate(input: AgentContext): boolean {
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<MisconceptionDetection> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                likelihood: 0,
                error: "Invalid input"
            };
        }

        try {
            const objective = context.studentContext?.currentObjective || {
                description: 'Unknown objective',
                correctConcept: 'Unknown'
            };

            const prompt = `## Learning Objective
${objective.description}

## Correct Concept Definition
${objective.correctConcept || 'See objective above'}

## Student's Response (potentially incorrect)
"${context.studentInput}"

## Your Task
Diagnose if there's a misconception here.
- Identify what they seem to believe (their mental model)
- Rate likelihood this misconception is present
- Suggest diagnostic clarity (is it confirmed or uncertain?)
- Propose remedial strategy if misconception detected`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, MISCONCEPTION_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed) {
                return {
                    success: false,
                    confidence: 0,
                    likelihood: 0,
                    error: "Failed to diagnose misconception"
                };
            }

            return {
                success: true,
                confidence: parsed.likelihood || 0.5,
                likelihood: parsed.likelihood || 0,
                misconceptionId: parsed.misconceptionId,
                definition: parsed.definition,
                remedialStrategy: parsed.remedialStrategy,
                messageContent: parsed.definition
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                likelihood: 0,
                error: error.message
            };
        }
    }
}
