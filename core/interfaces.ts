
import type { Content, FunctionDeclaration, GenerateContentResponse } from '@google/genai';

// Standardized response from any AI provider (Cloud or Local)
export interface AiResponseStream {
    text?: string;
    functionCalls?: any[];
}

// The contract that any AI Adapter (Gemini, Local LLM, Rule Engine) must fulfill
export interface IAiService {
    // Streaming mode for conversational UI
    chatStream(
        history: Content[],
        message: string,
        systemInstruction: string,
        tools?: { functionDeclarations: FunctionDeclaration[] }[],
        image?: string,
        audio?: string
    ): AsyncGenerator<AiResponseStream, void, unknown>;

    // Atomic mode for Agent Reasoning loops (ReAct pattern)
    generateContent(
        model: string,
        contents: Content[],
        config?: any
    ): Promise<GenerateContentResponse>;

    getCanvasToolDefinition(): FunctionDeclaration;
    getCompetencyToolDefinition(): FunctionDeclaration;
}

// The contract for the system that executes actions (UI updates, navigation)
export interface IActionExecutor {
    execute(toolName: string, args: any, contextState?: any): Promise<{
        textResponse: string;
        visualBlock?: any;
    }>;
}

// Offline-ready storage contract
export interface IStorageAdapter {
    get(key: string): Promise<any>;
    set(key: string, value: any): Promise<void>;
    remove(key: string): Promise<void>;
}
