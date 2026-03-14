
import { GoogleGenAI } from "@google/genai";
import { ZodSchema } from "zod";
import { sanitizeAIText, repairJSON } from "./utils";
import { toast } from "../toast";

interface DefenseConfig {
    maxRetries?: number;
    logFailures?: boolean;
    thinkingBudget?: number;
}

/**
 * DEFENSIVE AI WRAPPER (Thandi Resilience Layer)
 * 
 * Ensures every AI call returns data that matches our application's expected types.
 * Handles cleaning, repairing, retrying, and provides a guaranteed fallback.
 */
export async function callAiDefensively<T>(
    ai: GoogleGenAI,
    model: string,
    prompt: string,
    schema: ZodSchema<T>,
    geminiSchema: any,
    fallback: T,
    config: DefenseConfig = { maxRetries: 2, logFailures: true }
): Promise<T> {
    let lastError: string = "";
    
    for (let attempt = 0; attempt <= (config.maxRetries || 0); attempt++) {
        try {
            // Append error context to the prompt on retries
            const effectivePrompt = attempt === 0 
                ? prompt 
                : `${prompt}\n\n[REPAIR INSTRUCTION]: Your previous response was invalid JSON or did not match the required schema. Error: ${lastError}. Please provide ONLY a valid JSON object matching the requested schema.`;

            // Note: 1.5 Flash does not support thinkingConfig, so we do not pass it here.
            const response = await ai.models.generateContent({
                model: model,
                contents: effectivePrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: geminiSchema,
                    temperature: attempt === 0 ? 0.4 : 0.1, // Decrease randomness on retry
                }
            });

            const rawText = response.text || "";
            const sanitizedText = sanitizeAIText(rawText);
            
            let parsed;
            try {
                parsed = JSON.parse(sanitizedText);
            } catch (parseErr) {
                // Heuristic Repair attempt
                const repaired = repairJSON(sanitizedText);
                parsed = JSON.parse(repaired);
            }

            const validation = schema.safeParse(parsed);
            
            if (validation.success) {
                return validation.data;
            } else {
                lastError = validation.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join(', ');
                throw new Error(`Validation failed: ${lastError}`);
            }

        } catch (err: any) {
            console.warn(`[AI Defense] Attempt ${attempt + 1} failed: ${err.message}`);
            lastError = err.message;
            
            if (attempt === config.maxRetries && config.logFailures) {
                console.error(`[AI Defense] Final failure on prompt: "${prompt.substring(0, 100)}..."`);
            }
            
            // Linear backoff before retry
            if (attempt < (config.maxRetries || 0)) {
                await new Promise(res => setTimeout(res, (attempt + 1) * 500));
            }
        }
    }

    // ABSOLUTE FALLBACK
    // If all else fails, return the fallback object to keep the UI from crashing.
    return fallback;
}
