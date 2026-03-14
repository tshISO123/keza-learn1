
import { CoreMessage, StreamChunk, GenerationConfig, ToolDefinition } from "./types";
import { ZodSchema } from "zod";

export interface IAIProvider {
    id: string;
    name: string;
    
    /**
     * Standard non-streaming completion.
     * Useful for one-off tasks like "Generate Quiz" or "Analyze Report".
     */
    generate(
        messages: CoreMessage[], 
        config?: GenerationConfig,
        tools?: ToolDefinition[]
    ): Promise<{ text: string; toolCalls?: any[] }>;

    /**
     * Streaming chat completion.
     * Used for the main Tutor chat interface.
     */
    stream(
        messages: CoreMessage[], 
        config?: GenerationConfig,
        tools?: ToolDefinition[]
    ): AsyncGenerator<StreamChunk, void, unknown>;

    /**
     * Enforce a strict JSON output using Zod validation.
     * Includes automatic retry/repair logic inside the provider.
     */
    generateStructured<T>(
        messages: CoreMessage[],
        zodSchema: ZodSchema<T>,
        config?: GenerationConfig
    ): Promise<T | null>;

    /**
     * Optional: Connect to real-time voice/video capabilities.
     * Throws error if provider (e.g., Local/GPT-3.5) doesn't support it.
     */
    connectLive?(
        onAudio: (data: Float32Array) => void, 
        onClose: () => void
    ): Promise<any>;
}
