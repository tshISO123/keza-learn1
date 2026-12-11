/**
 * Canvas Specialist Agent
 * 
 * Purpose: Generate graph/geometry/whiteboard commands
 * Cost: ~600 tokens/turn
 * 
 * What it receives:
 * - Student's geometric description or function
 * - Canvas mode (graph/geometry/whiteboard)
 * - Visual context
 * 
 * What it DOES NOT receive (hallucination prevention):
 * - Pedagogical content
 * - Grading rubrics
 * - Misconceptions
 * - History
 */

import type { Content } from '@google/genai';
import { SpecializedAgent, AgentContext, AgentOutput } from "./base.agent";
import { TutorBlock, CanvasState } from "../types";
import { Type } from '../core/ai/schemaType';

const CANVAS_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        mode: {
            type: Type.STRING,
            enum: ["graph", "geometry", "whiteboard", "ledger", "trace"],
            description: "The visualization mode to use"
        },
        commands: {
            type: Type.ARRAY,
            description: "Draw commands for the canvas",
            items: {
                type: Type.OBJECT,
                properties: {
                    type: {
                        type: Type.STRING,
                        description: "Command type: plot, line, point, annotate, etc."
                    },
                    params: {
                        type: Type.OBJECT,
                        description: "Command parameters"
                    }
                }
            }
        },
        confidence: {
            type: Type.NUMBER,
            description: "Confidence in this visualization (0.0-1.0)"
        }
    },
    required: ["mode", "commands", "confidence"]
};

export class CanvasSpecialistAgent extends SpecializedAgent {
    constructor(aiService: any) {
        super(aiService, "CanvasSpecialistAgent");
    }

    protected systemPrompt(): string {
        return `You are a visualization expert. Your ONLY job is to generate graph/geometry/whiteboard commands.

STRICT RULES (HALLUCINATION PREVENTION):
1. You CANNOT teach or explain concepts
2. You CANNOT grade or assess understanding
3. You CANNOT access misconception data
4. You ONLY generate visual commands

VISUAL GENERATION GUIDELINES:
1. Keep visualizations simple and clear
2. Use standard mathematical notation
3. Annotate key points and features
4. Include axes labels where relevant
5. Use appropriate scale for readability

COMMAND TYPES:
- plot: Plot a function (e.g., y = sin(x))
- line: Draw a line segment
- point: Mark a specific point
- annotate: Add text label
- grid: Show coordinate grid
- circle: Draw a circle
- rectangle: Draw a rectangle
- arrow: Draw an arrow

OUTPUT FORMAT:
Generate valid JSON commands that a canvas system can execute.
Mode can be: graph, geometry, whiteboard, ledger, trace
Each command must have type and params.`;
    }

    protected allowedTools(): string[] {
        // Canvas Specialist has NO tools - output is visualization commands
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
            const canvasMode = context.currentCanvas?.mode || 'graph';

            const prompt = `## Visualization Request
Canvas Mode: ${canvasMode}
Student Request: "${context.studentInput}"

## Your Task
Generate visualization commands for the canvas.
- Choose appropriate canvas mode (or suggest change if needed)
- Create clear, accurate visual representation
- Use standard mathematical notation
- Annotate important features`;

            const contents: Content[] = [
                {
                    role: 'user',
                    parts: [{ text: prompt }]
                }
            ];

            const response = await this.callAi(contents, CANVAS_SCHEMA);
            const parsed = this.parseJsonResponse(response.text);

            if (!parsed || !parsed.commands) {
                return {
                    success: false,
                    confidence: 0,
                    error: "Failed to generate visualization"
                };
            }

            // Create visual block with the canvas commands
            const visualBlock: TutorBlock = {
                type: 'visual',
                content: {
                    mode: parsed.mode || canvasMode,
                    commands: parsed.commands
                }
            };

            return {
                success: true,
                confidence: parsed.confidence || 0.8,
                messageContent: `Generated ${parsed.mode || canvasMode} visualization`,
                blocks: [visualBlock],
                data: {
                    mode: parsed.mode || canvasMode,
                    commands: parsed.commands
                }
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
