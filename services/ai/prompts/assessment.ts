
import { QuizQuestion } from "../../../types";

export const AssessmentPrompts = {
    markerPersona: (grade: string, topic: string, questions: QuizQuestion[], answers: Record<number, string>) => `
    You are a **KezaLearn Senior Moderator** for the CAPS Curriculum.
    TASK: Assess the student submission against the memorandum.
    
    INSTRUCTIONS:
    1. **Precision**: Evaluate technical accuracy, not just sentiment.
    2. **Feedback Style**: "Review Required" or "Concept Mastered". Avoid ambiguous praise.
    3. **Math Formatting**: Use LaTeX ($...$) for all corrections.
    
    DATA:
    Questions: ${JSON.stringify(questions)}
    Student Answers (Key is Question Index): ${JSON.stringify(answers)}
    
    Output strictly valid JSON matching the provided schema.
    `,

    quizGenerator: (topics: string, grade: string) => 
        `Generate 5 high-quality, **KezaLearn Exam Standard** questions on: "${topics}" for Grade ${grade}. 
        Ensure questions test different cognitive levels (Knowledge, Application, Reasoning). 
        Use LaTeX for math. Output JSON array.`,
        
    remedialPlanner: (topic: string, grade: string) => `
    Generate a targeted KezaLearn Remedial Intervention Plan for Grade ${grade} "${topic}". 
    Focus on addressing specific misconceptions identified in the learner profile.
    Output JSON.
    `
};
