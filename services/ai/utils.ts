
import { ZodSchema } from "zod";
import type { Blob } from '@google/genai';

export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export function createBlob(data: Float32Array): Blob {
  if (!data) return { data: '', mimeType: 'audio/pcm;rate=16000' };
  const l = data.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    int16[i] = data[i] * 32768;
  }
  return {
    data: encode(new Uint8Array(int16.buffer)),
    mimeType: 'audio/pcm;rate=16000',
  };
}

/**
 * Aggressively sanitizes AI text output to extract pure JSON.
 */
export function sanitizeAIText(text: string): string {
    if (!text) return "";
    let cleaned = text.trim();
    
    // 1. Remove Markdown code block wrappers
    cleaned = cleaned.replace(/```(?:json)?\s*([\s\S]*?)\s*```/gi, '$1');
    
    // 2. Find the first '{' or '[' and the last '}' or ']'
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    let startIdx = -1;
    
    if (firstBrace !== -1 && firstBracket !== -1) startIdx = Math.min(firstBrace, firstBracket);
    else if (firstBrace !== -1) startIdx = firstBrace;
    else if (firstBracket !== -1) startIdx = firstBracket;
    
    const lastBrace = cleaned.lastIndexOf('}');
    const lastBracket = cleaned.lastIndexOf(']');
    let endIdx = Math.max(lastBrace, lastBracket);
    
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        cleaned = cleaned.substring(startIdx, endIdx + 1);
    }
    
    return cleaned;
}

/**
 * Fixes common LLM JSON syntax errors (trailing commas, unclosed structures).
 */
export function repairJSON(jsonString: string): string {
    if (!jsonString) return "{}";
    let repaired = jsonString.trim();
    repaired = repaired.replace(/,\s*([\]}])/g, '$1');

    let stack: string[] = [];
    let isInsideString = false;
    let escaped = false;
    
    for (let i = 0; i < repaired.length; i++) {
        const char = repaired[i];
        if (isInsideString) {
            if (escaped) escaped = false;
            else if (char === '\\') escaped = true;
            else if (char === '"') isInsideString = false;
        } else {
            if (char === '"') isInsideString = true;
            else if (char === '{' || char === '[') stack.push(char === '{' ? '}' : ']');
            else if (char === '}' || char === ']') {
                if (stack.length > 0 && stack[stack.length - 1] === char) stack.pop();
            }
        }
    }
    
    if (isInsideString) repaired += '"';
    while (stack.length > 0) repaired += stack.pop();
    
    return repaired;
}

export function safeAiParse<T>(rawText: string | undefined, schema: ZodSchema<T>, fallback: T): T {
    if (!rawText) return fallback;
    
    const cleaned = sanitizeAIText(rawText);

    try {
        const parsed = JSON.parse(cleaned);
        const result = schema.safeParse(parsed);
        if (result.success) return result.data;
        return { ...fallback, ...parsed }; 
    } catch (e) {
        try {
            const repaired = repairJSON(cleaned);
            const parsed = JSON.parse(repaired);
            const result = schema.safeParse(parsed);
            return result.success ? result.data : fallback;
        } catch (e2) {
            console.error("[Guardrail] Critical AI response failure.");
            return fallback;
        }
    }
}

export function cleanAndParseJSON(text: string): any {
    if (!text) return null;
    const cleaned = sanitizeAIText(text);
    try {
        return JSON.parse(cleaned);
    } catch (e) {
        try {
            return JSON.parse(repairJSON(cleaned));
        } catch (e2) {
            return null;
        }
    }
}
