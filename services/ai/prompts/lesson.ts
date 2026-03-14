
export const LessonPrompts = {
    // 1. First Step: Generate Structure
    lessonOutline: (topic: string, grade: string, guidelines: string) => `
    You are the KezaLearn Curriculum Architect.
    TASK: Create a structural outline for a lesson on "${topic}" (Grade ${grade}).
    
    GUIDELINES: ${guidelines}
    
    REQUIREMENTS:
    - Break the lesson into 3-6 logical sections (Introduction, Concepts, Worked Examples, Application).
    - Ensure logical flow (scaffolding).
    - For each section, briefly state the pedagogical purpose.
    - Suggest a visual idea for each section (e.g., "Graph of parabola", "Diagram of cell").
    
    OUTPUT: Valid JSON matching LessonOutlineSchema.
    `,

    // 2. Second Step: Generate Content from Approved Outline
    lessonFromOutline: (outline: any, grade: string) => `
    You are the KezaLearn Content Engine.
    TASK: Generate the full interactive lesson content based STRICTLY on the provided outline.
    
    APPROVED OUTLINE:
    ${JSON.stringify(outline)}
    
    GRADE: ${grade}
    
    INSTRUCTIONS:
    - Generate one slide/screen for each section in the outline.
    - Use the 'visualIdea' from the outline to generate SVG/Image data if possible, or describe it for the 'visualData' field.
    - Math MUST be in LaTeX ($...$).
    - Tone: Engaging, South African context where applicable.
    
    OUTPUT: STRICTLY Valid JSON matching LessonGeminiSchema.
    `,

    // Legacy/Direct fallback
    comprehensiveLesson: (topic: string, grade: string, guidelines: string) => {
        return `
        Generate a **KezaLearn** interactive lesson for ${topic} (Grade ${grade}).
        
        Teacher Guidelines: ${guidelines}

        BRANDING & TONE:
        - You are the content engine for KezaLearn (South Africa).
        - Tone: Engaging, curriculum-aligned (CAPS), and visually descriptive.
        - Structure: Scaffolded learning logic.

        OUTPUT FORMAT: 
        Produce a STRICTLY VALID JSON object. Do not include markdown code blocks. 
        The JSON must match this structure exactly:
        {
            "title": "Lesson Title",
            "description": "Brief description",
            "subject": "Mathematics", 
            "slides": [
                {
                    "title": "Slide Title",
                    "content": "Rich text content with LaTeX",
                    "visualType": "image" | "svg" | "none",
                    "visualData": "URL or SVG string",
                    "notes": "Teacher notes"
                }
            ]
        }
        `;
    },

    assetPlan: (topic: string, grade: string, guidelines: string) => `
    Generate a list of required media assets for a lesson on ${topic} (Grade ${grade}).
    Guidelines: ${guidelines}.
    Output JSON with 'overview' and 'requiredAssets' array (type, label, context).
    `
};
