
export * from './types';
export * from './features';

import { MathematicsConfig } from "./subjects/math";
import { AccountingConfig } from "./subjects/accounting";
import { InformationTechnologyConfig } from "./subjects/it";
import { PhysicalSciencesConfig } from "./subjects/science";
import { GeographyConfig } from "./subjects/geography";
import { GraphingLabConfig } from "./subjects/graphing";
import { IntuitionLabConfig } from "./subjects/intuition";
import { Type } from '../core/ai/schemaType';
import type { FunctionDeclaration } from '@google/genai';
import {
    getSubjectToolInventory,
    setCourseSubjectToolSelection,
    getCourseSubjectToolSelection,
    getEnabledSubjectToolIds,
    resolveSubjectTools,
} from "./subjectToolInventory";

export interface SubjectConfig {
    id: string;
    name: string;
    systemInstruction: string;
    visuals: {
        primaryColor: string;
        secondaryColor: string;
        icon: string;
        pulseColor: string;
        theme: 'slate' | 'paper';
    };
    toolbarType: 'math' | 'it' | 'accounting' | 'science' | 'none';
    tools: FunctionDeclaration[];
    config?: {
        temperature: number;
        thinkingBudget: number;
    };
}

export const ACTION_PROPOSAL_SCHEMA = {
    type: Type.OBJECT,
    properties: {
        proposals: {
            type: Type.ARRAY,
            description: "Detailed pedagogical next steps. Each proposal must have a messageContent intended for the student.",
            items: {
                type: Type.OBJECT,
                properties: {
                    strategy: { type: Type.STRING },
                    reasoning: { type: Type.STRING },
                    confidence: { type: Type.NUMBER },
                    messageContent: { 
                        type: Type.STRING, 
                        description: "The text shown to the student. Must be conversational and encouraging." 
                    },
                    subgoals: {
                        type: Type.ARRAY,
                        description: "A step-by-step logical plan of how you will address the user's request. E.g. ['Identify equation', 'Isolate variable', 'Solve'].",
                        items: { type: Type.STRING }
                    },
                    toolRequests: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                toolName: { type: Type.STRING },
                                parameters: { 
                                    type: Type.STRING,
                                    description: "JSON stringified object containing tool arguments. Must be valid JSON."
                                }
                            },
                            required: ["toolName", "parameters"]
                        }
                    }
                },
                required: ["strategy", "reasoning", "confidence", "messageContent", "subgoals"]
            }
        }
    },
    required: ["proposals"]
};

export const SUBJECT_REGISTRY: Record<string, SubjectConfig> = {
    "mathematics": MathematicsConfig,
    "accounting": AccountingConfig,
    "information-technology": InformationTechnologyConfig,
    "physical-sciences": PhysicalSciencesConfig,
    "geography": GeographyConfig,
    "graphing-lab": GraphingLabConfig,
    "intuition-lab": IntuitionLabConfig,
};

export interface SubjectConfigOptions {
    courseId?: string;
}

export const getSubjectConfig = (subjectName: string, options?: SubjectConfigOptions): SubjectConfig => {
    const key = subjectName.toLowerCase().replace(/\s+/g, '-');
    const base = SUBJECT_REGISTRY[key] || SUBJECT_REGISTRY["mathematics"];
    return {
        ...base,
        tools: resolveSubjectTools(base.id, base.tools, options),
    };
};

export {
    getSubjectToolInventory,
    setCourseSubjectToolSelection,
    getCourseSubjectToolSelection,
    getEnabledSubjectToolIds,
};
