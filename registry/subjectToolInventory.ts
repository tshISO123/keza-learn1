import type { FunctionDeclaration } from '@google/genai';
import { TOOLS } from "../services/ai/tools";

export interface SubjectToolInventoryItem {
    id: string;
    label: string;
    description: string;
    allowedSubjects: string[];
    defaultSubjects: string[];
}

const STORAGE_KEY = 'keza.subjectToolAssignments.v1';

const TOOL_CATALOG: Record<string, SubjectToolInventoryItem & { declaration?: FunctionDeclaration }> = {
    updateCanvas: {
        id: 'updateCanvas',
        label: 'Smart Board Canvas',
        description: 'Draws graphs, tables, and structured visuals on the board.',
        allowedSubjects: ['mathematics', 'accounting', 'information-technology', 'physical-sciences', 'geography', 'graphing-lab'],
        defaultSubjects: ['mathematics', 'accounting', 'information-technology', 'physical-sciences', 'geography', 'graphing-lab'],
        declaration: TOOLS.updateCanvas as any,
    },
    assessCompetency: {
        id: 'assessCompetency',
        label: 'Competency Assessment',
        description: 'Marks objectives achieved for a student topic/session.',
        allowedSubjects: ['mathematics', 'accounting', 'information-technology', 'physical-sciences', 'geography', 'graphing-lab', 'intuition-lab'],
        defaultSubjects: ['mathematics', 'accounting', 'information-technology', 'physical-sciences', 'geography', 'graphing-lab', 'intuition-lab'],
        declaration: TOOLS.assessCompetency as any,
    },
    googleSearch: {
        id: 'googleSearch',
        label: 'Web Search',
        description: 'Fetches current-events information for context.',
        allowedSubjects: ['physical-sciences', 'geography'],
        defaultSubjects: ['physical-sciences', 'geography'],
        declaration: TOOLS.googleSearch as any,
    },
    renderIntuitionScene: {
        id: 'renderIntuitionScene',
        label: 'Intuition Scene Renderer',
        description: 'Builds animated scene steps for Intuition Lab visual reasoning.',
        allowedSubjects: ['intuition-lab'],
        defaultSubjects: ['intuition-lab'],
    },
};

type AssignmentMap = Record<string, string[]>;

let memoryAssignments: AssignmentMap = {};

const assignmentKey = (courseId: string, subjectId: string) => `${courseId}::${subjectId}`;

const readAssignments = (): AssignmentMap => {
    if (typeof window === 'undefined' || !window.localStorage) return memoryAssignments;
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return memoryAssignments;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
    } catch {
    }
    return memoryAssignments;
};

const writeAssignments = (next: AssignmentMap) => {
    memoryAssignments = next;
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
    }
};

const sanitizeToolIdsForSubject = (subjectId: string, toolIds: string[]): string[] => {
    const deduped = Array.from(new Set(toolIds));
    return deduped.filter((id) => TOOL_CATALOG[id]?.allowedSubjects.includes(subjectId));
};

export const getSubjectToolInventory = (subjectId: string, courseId?: string): Array<SubjectToolInventoryItem & { enabled: boolean }> => {
    const assigned = courseId ? getCourseSubjectToolSelection(courseId, subjectId) : null;
    const defaultSet = new Set(
        Object.values(TOOL_CATALOG)
            .filter((tool) => tool.defaultSubjects.includes(subjectId))
            .map((tool) => tool.id)
    );
    const activeSet = new Set(assigned ?? Array.from(defaultSet));

    return Object.values(TOOL_CATALOG)
        .filter((tool) => tool.allowedSubjects.includes(subjectId))
        .map(({ declaration: _declaration, ...tool }) => ({
            ...tool,
            enabled: activeSet.has(tool.id),
        }));
};

export const setCourseSubjectToolSelection = (courseId: string, subjectId: string, toolIds: string[]): string[] => {
    const sanitized = sanitizeToolIdsForSubject(subjectId, toolIds);
    const current = readAssignments();
    const key = assignmentKey(courseId, subjectId);
    writeAssignments({
        ...current,
        [key]: sanitized,
    });
    return sanitized;
};

export const getCourseSubjectToolSelection = (courseId: string, subjectId: string): string[] | null => {
    const current = readAssignments();
    const key = assignmentKey(courseId, subjectId);
    const configured = current[key];
    if (!configured) return null;
    return sanitizeToolIdsForSubject(subjectId, configured);
};

const resolveEnabledToolIds = (subjectId: string, courseId?: string): string[] => {
    const assigned = courseId ? getCourseSubjectToolSelection(courseId, subjectId) : null;
    if (assigned) return assigned;
    return Object.values(TOOL_CATALOG)
        .filter((tool) => tool.defaultSubjects.includes(subjectId))
        .map((tool) => tool.id);
};

export const getEnabledSubjectToolIds = (subjectId: string, courseId?: string): string[] => {
    return resolveEnabledToolIds(subjectId, courseId);
};

export const resolveSubjectTools = (
    subjectId: string,
    baseTools: FunctionDeclaration[],
    options?: { courseId?: string }
): FunctionDeclaration[] => {
    const baseMap = new Map(baseTools.map((tool) => [tool.name, tool] as const));
    const enabledToolIds = resolveEnabledToolIds(subjectId, options?.courseId);

    return enabledToolIds
        .map((toolId) => baseMap.get(toolId) ?? TOOL_CATALOG[toolId]?.declaration)
        .filter((tool): tool is FunctionDeclaration => Boolean(tool));
};
