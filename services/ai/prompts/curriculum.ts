
export const CurriculumPrompts = {
    curriculumDesigner: (context: { subject: string, grade: string, standard: string }, text: string) => `
    Curriculum Structuring Engine active.
    Standard: ${context.standard}.
    Task: Extract pedagogical structure (Strands -> Topics -> Outcomes) from the source text.
    Constraint: Ensure all learning outcomes map to Bloom's Taxonomy levels.
    SOURCE: ${text.substring(0, 50000)}
    `
};
