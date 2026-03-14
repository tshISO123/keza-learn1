
import { TutorPrompts } from "./prompts/tutor";
import { AssessmentPrompts } from "./prompts/assessment";
import { CurriculumPrompts } from "./prompts/curriculum";
import { LessonPrompts } from "./prompts/lesson";
import { AnalyticsPrompts } from "./prompts/analytics";

/**
 * Centralized Prompt Registry.
 * Aggregates specialized prompt modules for easier maintenance.
 */
export const PROMPTS = {
    ...TutorPrompts,
    ...AssessmentPrompts,
    ...CurriculumPrompts,
    ...LessonPrompts,
    ...AnalyticsPrompts,
    
    // Legacy aliases if needed
    tutorSystem: TutorPrompts.systemInstruction,
    liveTutor: TutorPrompts.liveVoiceInstruction
};
