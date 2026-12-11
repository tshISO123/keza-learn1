import type { Content } from '@google/genai';
import { ZodSchema } from "zod";
import { IAIProvider } from "../../../core/ai/interface";
import { CoreMessage, GenerationConfig, ToolDefinition } from "../../../core/ai/types";
import { cleanAndParseJSON } from "../utils";
import { api } from "../../api";

/**
 * Gemini, reached only through the backend proxy (/api/ai/*).
 * The browser holds no API key: the server picks the model, checks the
 * user's session and school quota, and validates any tool calls.
 */
export class GeminiProvider implements IAIProvider {
    id = 'gemini';
    name = 'Google Gemini (via Keza API)';

    // --- MAPPERS: Convert Generic <-> Google Types ---

    private mapToGeminiContent(messages: CoreMessage[]): Content[] {
        return messages.map(m => {
            const parts: any[] = [{ text: m.content }];
            if (m.images && m.images.length > 0) {
                m.images.forEach(img => {
                    // Expecting "data:image/png;base64,..."
                    const [header, data] = img.split(',');
                    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
                    parts.push({ inlineData: { mimeType, data } });
                });
            }
            return { role: m.role === 'assistant' ? 'model' : 'user', parts };
        });
    }

    private mapTools(tools?: ToolDefinition[]): any {
        if (!tools || tools.length === 0) return undefined;
        return [{
            functionDeclarations: tools.map(t => ({ name: t.name, description: t.description, parameters: t.parameters }))
        }];
    }

    private body(messages: CoreMessage[], config?: GenerationConfig, tools?: ToolDefinition[]) {
        return {
            contents: this.mapToGeminiContent(messages),
            config: {
                temperature: config?.temperature,
                maxOutputTokens: config?.maxTokens,
                responseMimeType: config?.jsonSchema ? 'application/json' : undefined,
                responseSchema: config?.jsonSchema,
                tools: this.mapTools(tools),
            },
        };
    }

    // --- IMPLEMENTATION ---

    async generate(messages: CoreMessage[], config?: GenerationConfig, tools?: ToolDefinition[]) {
        const res = await api.ai.generate(this.body(messages, config, tools));
        return { text: res?.text || "", toolCalls: res?.toolCalls };
    }

    async *stream(messages: CoreMessage[], config?: GenerationConfig, tools?: ToolDefinition[]) {
        const body = this.body(messages, { temperature: config?.temperature }, tools);
        let n = 0;
        for await (const chunk of api.ai.stream(body)) {
            const toolCalls = chunk.toolCalls?.map((fc: any) => ({ ...fc, id: `call-${Date.now()}-${n++}` }));
            yield {
                textDelta: chunk.textDelta || "",
                toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
            };
        }
    }

    async generateStructured<T>(messages: CoreMessage[], schema: ZodSchema<T>, config?: GenerationConfig): Promise<T | null> {
        const convo = [...messages];
        for (let i = 0; i < 3; i++) {
            try {
                const res = await this.generate(convo, { ...config, temperature: 0.1 });
                if (!res.text) throw new Error("Empty response");

                const validation = schema.safeParse(cleanAndParseJSON(res.text));
                if (validation.success === true) return validation.data;

                const message = validation.success === false ? validation.error.message : 'unknown';
                convo.push({ role: 'user', content: `Your JSON was invalid. Error: ${message}. Please fix format.` });
            } catch (e) {
                await new Promise(r => setTimeout(r, (i + 1) * 500));
            }
        }
        return null;
    }

    // Real-time voice (Gemini Live) is not implemented. Exposing it safely needs
    // short-lived tokens minted by the backend; until then it is reported as unsupported.
    async connectLive(): Promise<never> {
        throw new Error('Live voice is not available yet.');
    }
}
