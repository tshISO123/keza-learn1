/**
 * Lab Reflection Analyst Agent
 * 
 * Purpose: Evaluate intuition lab reflections
 * Cost: ~400 tokens
 * 
 * What it receives:
 * - Reflection prompt
 * - Student's reflection text
 * - Expected learning insights
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Teaching content
 * - Quiz grading
 * - Tutor history
 * - Canvas state
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { Type } from '../core/ai/schemaType';

export interface LabReflectionAnalysis extends AgentOutput {
    insightLevel: "deep" | "moderate" | "surface" | "minimal";
    evidence: string;
    misconceptions?: string[];
}

const LAB_REFLECTION_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        insightLevel: {
            type: Type.STRING,
            enum: ["deep", "moderate", "surface", "minimal"],
            description: "Depth of insight shown in reflection"
        },
        evidence: {
            type: Type.STRING,
            description: "What evidence shows this insight level?"
        },
        misconceptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Any misconceptions evident in reflection"
        },
        confidence: {
            type: Type.NUMBER,
            description: "Confidence in this analysis (0.0-1.0)"
        }
    },
    required: ["insightLevel", "evidence", "confidence"]
};

export class LabReflectionAnalystAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "LabReflectionAnalystAgent");
    }

    protected systemPrompt(): string {
        return `You are an expert in evaluating student reflection and metacognition. Your ONLY job is to assess the quality and depth of lab reflections.

REFLECTION ANALYSIS GUIDELINES:
1. Assess depth of thinking (not writing quality)
2. Look for evidence of learning insights
3. Identify gaps in understanding from reflection
4. Do NOT teach or correct

INSIGHT LEVELS:
- DEEP: Student connects concepts, explains mechanisms, shows transfer
  Example: "When I changed a, the parabola got wider because a multiplies the x² term"
  
- MODERATE: Student identifies relationships, traces one concept
  Example: "Changing a changes the shape of the parabola"
  
- SURFACE: Student describes observations only
  Example: "When I change a, something happens to the graph"
  
- MINIMAL: Vague or off-topic reflection
  Example: "This was fun" or "I don't know"

ANALYSIS PROCESS:
1. What mathematical observations did they make?
2. Did they explain WHY (causation vs correlation)?
3. Did they connect multiple concepts?
4. Are there conceptual errors in their thinking?

OUTPUT:
- insightLevel: deep, moderate, surface, or minimal
- evidence: Quote or description supporting this level
- misconceptions: Errors evident in reflection
- confidence: How sure are we of this assessment`;
    }

    protected allowedTools(): string[] {
        // Lab Analyst has NO tools
        return [];
    }

    protected validate(input: AgentContext): boolean {
        return !!input.studentInput && input.studentInput.trim().length > 0;
    }

    public async execute(context: AgentContext): Promise<LabReflectionAnalysis> {
        if (!this.validate(context)) {
            return {
                success: false,
                confidence: 0,
                insightLevel: "minimal",
                evidence: "No input provided",
                error: "Invalid input"
            };
        }

        try {
            const lab = context.studentContext?.lab || {
                title: 'Lab Reflection',
                expectedInsights: 'Understanding of concepts demonstrated through experimentation'
            };

            const prompt = `## Lab Reflection Evaluation
Lab Title: ${lab.title}
Expected Learning Insights: ${lab.expectedInsights}

## Student's Reflection
"${context.studentInput}"

## Analysis Task
Evaluate the depth and quality of this reflection.
1. What insights does the student demonstrate?
2. How deeply do they understand the concepts?
3. Are there any misconceptions evident?
4. What level of reflection is this (deep, moderate, surface, minimal)?

Look for evidence of:
- Causal reasoning (why things happen, not just what)
- Connection of concepts
- Self-awareness about learning
- Accurate observations`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, LAB_REFLECTION_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || !parsed.insightLevel) {
                return {
                    success: false,
                    confidence: 0,
                    insightLevel: "minimal",
                    evidence: "Analysis failed",
                    error: "Failed to analyze reflection"
                };
            }

            return {
                success: true,
                confidence: parsed.confidence || 0.7,
                insightLevel: parsed.insightLevel as "deep" | "moderate" | "surface" | "minimal",
                evidence: parsed.evidence,
                misconceptions: parsed.misconceptions,
                messageContent: `Reflection analyzed: ${parsed.insightLevel} insight level`
            };
        } catch (error: any) {
            console.error(`[${this.agentName}] Error:`, error);
            return {
                success: false,
                confidence: 0,
                insightLevel: "minimal",
                evidence: error.message,
                error: error.message
            };
        }
    }
}
