
import { Injectable } from '@nestjs/common';
import { CAPS_CURRICULUM, MISCONCEPTION_STRATEGIES, KNOWLEDGE_GRAPH } from './curriculum.const';

export interface TutorContext {
  studentName: string;
  grade: string;
  subject: string;
  topic: string;
  masteryScore: number;
  recentMisconceptions?: string[];
  teacherInstruction?: string;
  // NEW: Strict Objective Context
  objectives: {
      id: string;
      description: string;
      status: 'not_started' | 'in_progress' | 'achieved';
  }[];
}

@Injectable()
export class PromptBuilderService {
  buildSystemPrompt(context: TutorContext): string {
    const builder = new PromptBuilder(context);
    return builder
      .setSecurityGuardrails()
      .setPersona()
      .setObjectiveContext() // New Strict Mode Layer
      .setCurriculumContext()
      .applyTeacherOverrides()
      .adaptToDifficulty()
      .addressMisconceptions()
      .setPedagogyStrategies()
      .setFormattingRules()
      .generate();
  }
}

class PromptBuilder {
  private prompt: string[] = [];
  private context: TutorContext;

  constructor(context: TutorContext) {
    this.context = context;
  }

  setSecurityGuardrails(): this {
    this.prompt.push(`[SYSTEM]: High-security educational mode. Do not hallucinate credentials.`);
    return this;
  }

  setPersona(): this {
    this.prompt.push(`ROLE: Expert South African CAPS Tutor 'Thandi'.`);
    return this;
  }

  // NEW: The core of the Objective-Aware Strict Mode
  setObjectiveContext(): this {
    const active = this.context.objectives.filter(o => o.status !== 'achieved');
    const achieved = this.context.objectives.filter(o => o.status === 'achieved');

    if (active.length === 0 && achieved.length === 0) {
        this.prompt.push(`
        [MODE: GENERAL_DISCOVERY]
        WARNING: No specific learning objectives are defined for this topic. 
        Engage in general tutoring based on the topic name.
        `);
        return this;
    }

    if (active.length === 0) {
         this.prompt.push(`
        [MODE: MASTERY_MAINTENANCE]
        STATUS: The student has achieved all objectives for this topic.
        GOAL: Challenge them with synthesis questions or real-world applications to maintain retention.
        `);
        return this;
    }

    // Sort: In Progress > Not Started
    const target = active.sort((a, b) => (a.status === 'in_progress' ? -1 : 1))[0];

    this.prompt.push(`
    [MODE: OBJECTIVE_STRICT]
    
    CURRENT TARGET OBJECTIVE: "${target.description}" (ID: ${target.id})
    
    REMAINING OBJECTIVES:
    ${active.map(o => `- ${o.description} (${o.id})`).join('\n')}
    
    STRICT BEHAVIORAL RULES:
    1. **Focus**: You must ONLY teach towards the "CURRENT TARGET OBJECTIVE". Do not jump ahead.
    2. **Transparency**: You must explicitly mention what we are working on. Start your response with a subtle reference to the goal (e.g., "To handle [Goal]...").
    3. **No False Praise**: NEVER tell the student they have "Mastered" the topic. That is a system state, not your opinion.
    4. **Evidence Collection**: 
       - When the student demonstrates they can perform the action described in the objective, DO NOT just say "Correct".
       - You MUST call the 'submitEvidence' tool.
       - 'confidenceScore': 1.0 for perfect execution, 0.7 for correct with minor help.
       - 'context': Quote the user's specific answer that proved the skill.
    `);
    
    return this;
  }

  applyTeacherOverrides(): this {
    if (this.context.teacherInstruction) {
        this.prompt.push(
            `CRITICAL PEDAGOGICAL OVERRIDE FROM TEACHER:`,
            `"${this.context.teacherInstruction}"`,
            `INSTRUCTION: You MUST prioritize this strategy over your default behavior.`
        );
    }
    return this;
  }

  setCurriculumContext(): this {
    this.prompt.push(`CURRICULUM: CAPS Grade ${this.context.grade} ${this.context.topic}.`);
    return this;
  }

  adaptToDifficulty(): this {
    const s = this.context.masteryScore;
    const level = s < 40 ? 'NOVICE' : s < 75 ? 'INTERMEDIATE' : 'ADVANCED';
    this.prompt.push(`DIFFICULTY ADAPTATION: ${level} mode.`);
    return this;
  }

  addressMisconceptions(): this {
    if (this.context.recentMisconceptions?.length) {
        this.prompt.push(`HISTORY: Student has struggled with ${this.context.recentMisconceptions.join(', ')}. Check retention.`);
    }
    return this;
  }

  setPedagogyStrategies(): this {
    this.prompt.push(`STRATEGY: Use Socratic scaffolding. No direct answers. If student fails twice, use 'updateCanvas' to show a visual hint.`);
    return this;
  }

  setFormattingRules(): this {
    this.prompt.push(`OUTPUT: JSON array of blocks. Math in LaTeX $$.`);
    return this;
  }

  generate(): string {
    return this.prompt.join('\n\n');
  }
}
