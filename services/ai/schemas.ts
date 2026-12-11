
import { z } from 'zod';
import { Type } from '../../core/ai/schemaType';

// --- Tutor Messaging Block ---
export const TutorBlockZodSchema = z.object({
  type: z.enum(['explanation', 'step', 'math', 'example', 'question', 'buttons', 'whiteboard', 'visual', 'thought_chain', 'hint'])
    .default('explanation'),
  content: z.any().transform(val => val ?? "").default(""),
  shapes: z.array(z.any()).default([])
});

export const TutorResponseZodSchema = z.array(TutorBlockZodSchema).default([{
    type: 'explanation',
    content: "I'm having a bit of trouble processing that. Could you try rephrasing?"
}]);

// --- Assessment Schema ---
export const AssessmentZodSchema = z.object({
  totalScore: z.number().min(0).max(100).default(0),
  totalMarks: z.number().min(0).default(10),
  studentMarks: z.number().min(0).default(0),
  feedback: z.string().max(500, "Feedback must be concise").default("Submission received."),
  achievedObjectiveIds: z.array(z.string()).default([]), // New
  masteryUpdate: z.object({
    bloomLevel: z.enum(['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create']).default('Remember'),
    difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
    scoreChange: z.number().min(-1).max(1).default(0)
  }).default({ bloomLevel: 'Remember', difficulty: 'Beginner', scoreChange: 0 }),
  questionFeedback: z.array(z.object({
    index: z.number(),
    score: z.number().default(0),
    feedback: z.string().default("Item marked."),
    correct: z.boolean().default(false)
  })).default([])
});

export const AssessmentGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    totalScore: { type: Type.NUMBER, description: "Percentage score (0-100)" },
    totalMarks: { type: Type.NUMBER },
    studentMarks: { type: Type.NUMBER },
    feedback: { type: Type.STRING },
    achievedObjectiveIds: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING },
        description: "List of objective IDs that the student has successfully demonstrated."
    },
    masteryUpdate: {
      type: Type.OBJECT,
      properties: {
        bloomLevel: { type: Type.STRING, enum: ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'] },
        difficulty: { type: Type.STRING, enum: ['Beginner', 'Intermediate', 'Advanced'] },
        scoreChange: { type: Type.NUMBER, description: "Float between -1.0 and 1.0 indicating progress change" }
      },
      required: ['bloomLevel', 'difficulty', 'scoreChange']
    },
    questionFeedback: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          index: { type: Type.NUMBER },
          score: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          correct: { type: Type.BOOLEAN }
        },
        required: ['index', 'score', 'feedback', 'correct']
      }
    }
  },
  required: ['totalScore', 'totalMarks', 'studentMarks', 'feedback', 'masteryUpdate', 'questionFeedback', 'achievedObjectiveIds']
};

export const QuizZodSchema = z.array(z.object({
  question: z.string(),
  type: z.enum(['mcq', 'open']),
  options: z.array(z.string()).optional(),
  correctAnswer: z.string().optional(),
  marks: z.number().optional()
}));

export const QuizGeminiSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      question: { type: Type.STRING },
      type: { type: Type.STRING, enum: ['mcq', 'open'] },
      options: { type: Type.ARRAY, items: { type: Type.STRING } },
      correctAnswer: { type: Type.STRING },
      marks: { type: Type.NUMBER }
    },
    required: ['question', 'type']
  }
};

export const CurriculumZodSchema = z.object({
  strands: z.array(z.object({
    name: z.string(),
    topics: z.array(z.object({
      name: z.string(),
      description: z.string(),
      subtopics: z.array(z.object({
        name: z.string(),
        difficulty_level: z.string().optional(),
        learning_outcomes: z.array(z.object({
          statement: z.string(),
          verbs: z.array(z.string()),
          depth_of_knowledge: z.number(),
          cognitive_process: z.string()
        }))
      }))
    }))
  }))
});

export const CurriculumGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    strands: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          topics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                subtopics: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      difficulty_level: { type: Type.STRING },
                      learning_outcomes: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            statement: { type: Type.STRING },
                            verbs: { type: Type.ARRAY, items: { type: Type.STRING } },
                            depth_of_knowledge: { type: Type.NUMBER },
                            cognitive_process: { type: Type.STRING }
                          },
                          required: ['statement', 'verbs', 'depth_of_knowledge', 'cognitive_process']
                        }
                      }
                    },
                    required: ['name', 'learning_outcomes']
                  }
                }
              },
              required: ['name', 'description', 'subtopics']
            }
          }
        },
        required: ['name', 'topics']
      }
    }
  },
  required: ['strands']
};

export const LessonAssetPlanZodSchema = z.object({
  overview: z.string(),
  requiredAssets: z.array(z.object({
    type: z.string(),
    label: z.string(),
    context: z.string()
  }))
});

export const LessonAssetPlanGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    overview: { type: Type.STRING },
    requiredAssets: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          type: { type: Type.STRING },
          label: { type: Type.STRING },
          context: { type: Type.STRING }
        },
        required: ['type', 'label', 'context']
      }
    }
  },
  required: ['overview', 'requiredAssets']
};

export const LessonZodSchema = z.object({
  title: z.string(),
  description: z.string(),
  subject: z.string().optional(),
  slides: z.array(z.object({
    title: z.string(),
    content: z.string(),
    visualType: z.string(),
    visualData: z.string(),
    notes: z.string().optional()
  }))
});

export const LessonGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    description: { type: Type.STRING },
    subject: { type: Type.STRING },
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
          visualType: { type: Type.STRING },
          visualData: { type: Type.STRING },
          notes: { type: Type.STRING }
        },
        required: ['title', 'content']
      }
    }
  }
};

export const LessonOutlineZodSchema = z.object({
  topic: z.string(),
  sections: z.array(z.object({
    title: z.string(),
    purpose: z.string(),
    visualIdea: z.string().optional()
  }))
});

export const LessonOutlineGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    topic: { type: Type.STRING },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          purpose: { type: Type.STRING, description: "Pedagogical goal of this section" },
          visualIdea: { type: Type.STRING, description: "Suggestion for a diagram or image" }
        },
        required: ['title', 'purpose']
      }
    }
  },
  required: ['topic', 'sections']
};

export const RemedialPlanZodSchema = z.object({
  simplifiedExplanation: z.string(),
  keyConcept: z.string(),
  practiceQuestions: z.array(z.any())
});

export const RemedialPlanGeminiSchema = {
  type: Type.OBJECT,
  properties: {
    simplifiedExplanation: { type: Type.STRING },
    keyConcept: { type: Type.STRING },
    practiceQuestions: { 
      type: Type.ARRAY, 
      items: { 
        type: Type.OBJECT, 
        properties: { 
          question: { type: Type.STRING } 
        } 
      } 
    }
  },
  required: ['simplifiedExplanation', 'keyConcept', 'practiceQuestions']
};

export const SchoolSummaryZodSchema = z.object({
  summary: z.string()
});

export const SchoolSummaryGeminiSchema = { 
  type: Type.OBJECT, 
  properties: { 
    summary: { type: Type.STRING } 
  } 
};

export const InterventionZodSchema = z.object({
  report: z.string()
});

export const InterventionGeminiSchema = { 
  type: Type.OBJECT, 
  properties: { 
    report: { type: Type.STRING } 
  } 
};

export const UserValidationSchema = z.object({
    email: z.string().email("Invalid email format"),
    name: z.string().min(2, "Name too short").max(50, "Name too long").default("Learner"),
    role: z.enum(['ADMIN', 'HEADMASTER', 'TEACHER', 'PARENT', 'STUDENT']).default('STUDENT'),
    grade: z.string().regex(/^(7|8|9|10|11|12|N\/A)$/, "Grade must be between 7-12").default("10")
});
