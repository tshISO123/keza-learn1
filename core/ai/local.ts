
import { IAiService, AiResponseStream } from '../interfaces';
import type { Content, FunctionDeclaration, GenerateContentResponse } from '@google/genai';

/**
 * High-Integrity Rule Engine for Offline Learning.
 * Provides fallback scaffolding when Gemini cloud is unreachable.
 */
export class LocalRuleBasedAI implements IAiService {
    async *chatStream(
        history: Content[],
        message: string,
        systemInstruction: string,
        tools?: { functionDeclarations: FunctionDeclaration[] }[],
        image?: string,
        audio?: string
    ): AsyncGenerator<AiResponseStream, void, unknown> {
        
        const lower = message.toLowerCase();
        const responseBlocks = [];

        // 1. Math: Quadratic Trigger
        if (lower.includes('quadratic') || lower.includes('formula') || lower.includes('x^2')) {
             responseBlocks.push({type: 'explanation', content: "Offline Mode: Let's look at the standard form of a quadratic equation."});
             responseBlocks.push({type: 'math', content: "ax^2 + bx + c = 0"});
             responseBlocks.push({type: 'question', content: "In the expression $2x^2 + 5x - 3$, what is your value for 'a'?"});
             responseBlocks.push({type: 'buttons', content: JSON.stringify([
                 { label: "a = 2", action: "correct_a" },
                 { label: "a = 5", action: "wrong_a" }
             ])});
        } 
        // 2. Math: Exponent Laws (Invisible 1 Case)
        else if (lower.includes('exponent') || lower.includes('power') || lower.includes('simplify')) {
             responseBlocks.push({type: 'explanation', content: "Offline Hint: Remember that every variable has a 'hidden' power of 1."});
             responseBlocks.push({type: 'math', content: "x = x^1"});
             responseBlocks.push({type: 'visual', content: { 
                 mode: 'x-ray',
                 title: "Invisible Exponent",
                 misconceptionData: { highlightTerm: 'x' }
             }});
        }
        // 3. Greeting / Onboarding
        else if (lower.match(/hello|hi|sawubona|start/)) {
             responseBlocks.push({type: 'explanation', content: "Sawubona! Thandi is here. You are currently **offline**, so I'm using my local rule-engine to assist you."});
             responseBlocks.push({type: 'buttons', content: JSON.stringify([
                 { label: "Algebra Review", action: "algebra" }, 
                 { label: "Trig Definitions", action: "trig" }
             ]) });
        }
        else {
             responseBlocks.push({type: 'explanation', content: "I'm currently offline and my local knowledge base is limited to core Math & Science concepts. Please reconnect for full curriculum access."});
        }

        yield { text: JSON.stringify(responseBlocks) };
    }

    async generateContent(model: string, contents: Content[], config?: any): Promise<GenerateContentResponse> {
        return {
            text: JSON.stringify({ 
                proposals: [{ 
                    strategy: "Offline", 
                    reasoning: "Network unavailable", 
                    confidence: 1, 
                    messageContent: "I'm currently working in offline mode. Please reconnect to access my full reasoning capabilities.",
                    toolRequests: []
                }] 
            }),
            candidates: [],
            promptFeedback: {}
        } as any;
    }

    getCanvasToolDefinition(): FunctionDeclaration {
        return { name: 'updateCanvas', description: 'Update visual board' } as any; 
    }

    getCompetencyToolDefinition(): FunctionDeclaration {
        return { name: 'assessCompetency', description: 'Log progress' } as any;
    }
}

export const localAiService = new LocalRuleBasedAI();
