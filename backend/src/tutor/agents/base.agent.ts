/**
 * Base Agent Framework
 * 
 * All specialized agents inherit from this base class to ensure:
 * 1. Consistent initialization
 * 2. Limited tool access (each agent only gets what it needs)
 * 3. Structured output format
 * 4. Hallucination prevention through isolation
 */

import { Content, GenerateContentResponse } from "@google/genai";
import { IAiService } from "../../../core/interfaces";
import { TutorBlock } from "../../../../types";

export interface AgentOutput {
    success: boolean;
    confidence: number;
    messageContent?: string;
    blocks?: TutorBlock[];
    toolRequests?: Array<{
        toolName: string;
        parameters: any;
    }>;
    data?: any; // For non-text outputs (e.g., grading decisions)
    error?: string;
}

export interface AgentContext {
    studentInput: string;
    studentContext: any;
    history: Content[];
    currentCanvas?: any;
    mediaBase64?: string;
}

export abstract class SpecializedAgent {
    protected aiService: IAiService;
    protected agentName: string;

    constructor(aiService: IAiService, agentName: string) {
        this.aiService = aiService;
        this.agentName = agentName;
    }

    /**
     * System prompt specific to this agent's role
     * Override in subclass to define agent behavior
     */
    protected abstract systemPrompt(): string;

    /**
     * Define which tools this agent has access to
     * MUST be restrictive - each agent only gets tools it needs
     */
    protected abstract allowedTools(): string[];

    /**
     * Validate input before processing
     * Prevents wasted API calls on invalid input
     */
    protected abstract validate(input: AgentContext): boolean;

    /**
     * Main execution method
     * Subclasses implement their specific logic here
     */
    public abstract execute(context: AgentContext): Promise<AgentOutput>;

    /**
     * Protected helper: Call AI with agent-specific configuration
     * Ensures consistent error handling and retry logic
     */
    protected async callAi(
        contents: Content[],
        responseSchema?: any,
        retries = 3,
        initialDelay = 2000
    ): Promise<GenerateContentResponse> {
        let lastError: any;

        for (let i = 0; i < retries; i++) {
            try {
                return await this.aiService.generateContent('gemini-3-flash-preview', contents, {
                    systemInstruction: this.systemPrompt(),
                    responseMimeType: responseSchema ? "application/json" : undefined,
                    responseSchema: responseSchema,
                    temperature: 0.7,
                    maxOutputTokens: 2048
                });
            } catch (error: any) {
                lastError = error;
                const errorStr = JSON.stringify(error);
                const isRateLimit = errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED');

                if (isRateLimit && i < retries - 1) {
                    const delay = initialDelay * Math.pow(2, i);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    continue;
                }
                throw error;
            }
        }
        throw lastError;
    }

    /**
     * Protected helper: Parse JSON output from AI
     */
    protected parseJsonResponse(text: string): any {
        try {
            return JSON.parse(text);
        } catch (e) {
            console.warn(`[${this.agentName}] JSON parse failed:`, e);
            return null;
        }
    }

    /**
     * Get agent metrics for monitoring
     */
    public getAgentInfo() {
        return {
            name: this.agentName,
            allowedTools: this.allowedTools()
        };
    }
}
