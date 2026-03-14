
// RE-EXPORT: Compatibility Layer
// This file ensures existing imports in the codebase don't break immediately.
// We are routing everything through the new AI Manager.

import { geminiService as newService } from './ai/index';

export const geminiService = newService;

// Re-export helper utils that were previously in this file if any
export { cleanAndParseJSON, createBlob, decodeAudioData } from './ai/utils';
