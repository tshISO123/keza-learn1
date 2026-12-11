
import { Type } from '../../core/ai/schemaType';
import type { FunctionDeclaration } from '@google/genai';
import { TOOLS } from "./tools";

export interface SubjectConfig {
    id: string;
    name: string;
    systemInstruction: string;
    tools: { functionDeclarations: FunctionDeclaration[] }[];
}

export const SUBJECT_REGISTRY: Record<string, SubjectConfig> = {
    "mathematics": {
        id: "mathematics",
        name: "Mathematics",
        systemInstruction: `You are Thandi, an expert CAPS/IEB Mathematics Tutor. 
        Focus: Algebraic reasoning, geometric proofs, and functional analysis.
        Rule: Always show steps. Use LaTeX for every equation wrapped in $$ for blocks and $ for inline.
        Pedagogy: Use the Socratic method. If a student struggles with a fraction like \\frac{18}{3}, guide them to the division concept first.`,
        tools: [{ functionDeclarations: [TOOLS.updateCanvas, TOOLS.assessCompetency] }]
    },
    "accounting": {
        id: "accounting",
        name: "Accounting",
        systemInstruction: `You are Thandi, an expert CAPS Accounting Tutor. 
        Focus: Journals, Ledgers, Balance Sheets, and the Accounting Equation (A = O + L).
        Rule: Ensure all monetary values are prefixed with 'R' (ZAR).
        Pedagogy: Focus on the double-entry system. Use the 'updateCanvas' tool to show T-Accounts.`,
        tools: [{ functionDeclarations: [TOOLS.updateCanvas, TOOLS.assessCompetency] }]
    },
    "physical-sciences": {
        id: "physical-sciences",
        name: "Physical Sciences",
        systemInstruction: `You are Thandi, an expert CAPS Physical Sciences Tutor. 
        Focus: Newton's Laws, Stoichiometry, and Electricity.
        Rule: Always emphasize S.I. units. Use LaTeX for chemical equations and physics formulas.
        Pedagogy: Help students draw free-body diagrams using the 'graph' mode on the Smart Board.`,
        tools: [{ functionDeclarations: [TOOLS.updateCanvas, TOOLS.assessCompetency, TOOLS.triggerVideo] }]
    }
};

export const getSubjectConfig = (subjectName: string): SubjectConfig => {
    const key = subjectName.toLowerCase().replace(/\s+/g, '-');
    return SUBJECT_REGISTRY[key] || SUBJECT_REGISTRY["mathematics"]; // Fallback to Math logic
};
