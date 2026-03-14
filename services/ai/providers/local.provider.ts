
import { IAIProvider } from "../../../core/ai/interface";
import { CoreMessage, StreamChunk } from "../../../core/ai/types";
import { ZodSchema } from "zod";

export class LocalProvider implements IAIProvider {
    id = 'local';
    name = 'Offline / Local LLM';

    // In a real scenario, this would fetch('http://localhost:11434/api/generate') for Ollama
    // For MVP, this is a Rule Engine fallback.

    async generate(messages: CoreMessage[]) {
        const lastMsg = messages[messages.length - 1].content.toLowerCase();
        
        if (lastMsg.includes('graph')) {
            return {
                text: "I am in offline mode. I can still plot graphs for you.",
                toolCalls: [{ name: 'updateCanvas', args: { mode: 'scientific', data: { commands: [{ type: 'plot', formula: 'sin(x)' }] } } }]
            };
        }

        return {
            text: "I am currently offline. My capabilities are limited to local tools (Graphing, Calculator) until connection is restored."
        };
    }

    async *stream(messages: CoreMessage[]) {
        const response = (await this.generate(messages)).text;
        // Simulate streaming
        const tokens = response.split(' ');
        for (const token of tokens) {
            await new Promise(r => setTimeout(r, 50));
            yield { textDelta: token + " " };
        }
    }

    async generateStructured<T>(messages: CoreMessage[], schema: ZodSchema<T>): Promise<T | null> {
        // Local models struggle with strict JSON schemas without fine-tuning.
        // We return null to force the UI to use default fallbacks.
        return null; 
    }
}
