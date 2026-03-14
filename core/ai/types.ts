
import { z } from 'zod';

// --- Generic Roles ---
export type AiRole = 'user' | 'assistant' | 'system' | 'function';

// --- Generic Message Structure ---
// This maps to OpenAI's "messages" or Gemini's "contents"
export interface CoreMessage {
    role: AiRole;
    content: string;
    // Optional multimodal attachments
    images?: string[]; // base64 strings
    toolCalls?: ToolCall[];
    toolResults?: ToolResult[];
}

// --- Tooling Abstractions ---
export interface ToolDefinition {
    name: string;
    description: string;
    parameters: any; // JSON Schema object
}

export interface ToolCall {
    id?: string;
    name: string;
    args: any;
}

export interface ToolResult {
    id?: string;
    name: string;
    result: any;
}

// --- Stream Response ---
export interface StreamChunk {
    textDelta: string;
    toolCalls?: ToolCall[];
    finishReason?: 'stop' | 'tool_calls' | 'length' | 'error';
}

// --- Configuration ---
export interface GenerationConfig {
    temperature?: number;
    maxTokens?: number;
    jsonSchema?: any; // For structured output enforcement
    stopSequences?: string[];
}
