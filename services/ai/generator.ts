
import { GoogleGenAI } from "@google/genai";
import { ZodSchema } from "zod";
import { cleanAndParseJSON } from "./utils";

/**
 * Enforces a strict contract on AI generation.
 * 
 * 1. Configures Gemini with a strict `responseSchema`.
 * 2. Parses the JSON output.
 * 3. Validates the parsed object against a Zod schema.
 * 4. Retries up to `retryCount` times if validation fails.
 * 
 * @param ai - The GoogleGenAI instance.
 * @param model - Model name (e.g., 'gemini-2.5-flash').
 * @param prompt - The input prompt.
 * @param zodSchema - The Zod schema for client-side validation.
 * @param geminiSchema - The Gemini `Type` schema for API-side enforcement.
 * @param retryCount - Number of retries on failure (default 3).
 */
export async function generateWithContract<T>(
    ai: GoogleGenAI, 
    model: string, 
    prompt: string, 
    zodSchema: ZodSchema<T>, 
    geminiSchema: any, 
    retryCount = 3
): Promise<T | null> {
    let lastError: any;

    for (let i = 0; i < retryCount; i++) {
        try {
            // Add a repair instruction if retrying
            let effectivePrompt = prompt;
            if (i > 0 && lastError) {
                effectivePrompt += `\n\nIMPORTANT: The previous attempt failed validation. \nError: ${lastError.message || 'Invalid JSON structure'}. \nEnsure you strictly follow the JSON schema.`;
            }

            const response = await ai.models.generateContent({
                model: model,
                contents: effectivePrompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: geminiSchema,
                    // Slightly lower temperature on retries for determinism
                    temperature: i > 0 ? 0.2 : 0.7 
                }
            });

            // 1. Parse JSON
            const parsedRaw = cleanAndParseJSON(response.text || "{}");
            if (!parsedRaw) {
                throw new Error("Failed to parse JSON string.");
            }

            // 2. Validate against Zod
            const validation = zodSchema.safeParse(parsedRaw);
            
            if (validation.success) {
                return validation.data;
            } else {
                // Validation failed
                const issues = validation.error.issues.map(iss => `${iss.path.join('.')}: ${iss.message}`).join(', ');
                throw new Error(`Schema Validation Failed: ${issues}`);
            }

        } catch (e: any) {
            console.warn(`[AI Contract] Attempt ${i + 1} failed:`, e.message);
            lastError = e;
            // Linear backoff: 500ms, 1000ms, etc.
            await new Promise(res => setTimeout(res, (i + 1) * 500));
        }
    }

    console.error("[AI Contract] All retries failed.", lastError);
    return null;
}
