/**
 * Assessment Agent
 * 
 * Post-session assessment ONLY.
 * Receives full session transcript and engagement data.
 * Evaluates once whether student achieved the objective.
 * 
 * This agent is STRICT and objective—no teaching, no partial credit assumptions.
 */

import { IAiService } from '../../../core/interfaces';
import { CollectedSessionData } from './session-data-collector';
import { logger } from '../../../../services/logger';

export interface AssessmentResult {
  objectiveId: string;
  achieved: boolean;
  confidenceScore: number; // 0.0-1.0
  evidenceType: 'session_completion' | 'skill_demonstration' | 'partial_mastery';
  reasoning: string;
  misconceptions?: string[];
  nextSteps?: string;
  responseMetadata?: {
    turnsMentioningObjective: number;
    correctionRounds: number;
    demonstrationClarity: 'clear' | 'partial' | 'unclear';
  };
}

export class AssessmentAgent {
  constructor(private aiService: IAiService) {}

  /**
   * Assess a complete session against an objective.
   * Called ONCE when session ends, not per-turn.
   */
  async assessSession(
    sessionData: CollectedSessionData,
    objective: { id: string; description: string; bloomLevel?: string }
  ): Promise<AssessmentResult> {
    try {
      // Build strict system prompt
      const systemPrompt = `You are a strict, objective educational assessor. 
Your ONLY job is to evaluate whether a student demonstrated understanding of a specific learning objective based on session transcript.

ASSESSMENT RULES:
1. Base your assessment ONLY on what the student explicitly said or demonstrated.
2. Do NOT give credit for:
   - Teaching received (only what student SHOWED they understood)
   - Partial or incomplete answers
   - Answers that seem lucky or guessed
   - Answers given with heavy hints/scaffolding
3. Score confidence 0.0-1.0:
   - 1.0: Student clearly, independently demonstrated the skill multiple times
   - 0.8-0.9: Student demonstrated with minimal errors or minor help
   - 0.6-0.7: Student showed partial understanding, made corrections when prompted
   - 0.4-0.5: Student struggled significantly, understood pieces only
   - 0.0-0.3: Student did NOT demonstrate the skill
4. Identify ANY misconceptions from their responses.
5. Recommend next teaching steps.
6. Be harsh. Better to under-credit than over-credit.`;

    // Build transcript
    const transcript = this.buildTranscript(sessionData);

    // Build engagement summary
    const engagementSummary = this.buildEngagementSummary(sessionData.engagement);

    const userPrompt = `
LEARNING OBJECTIVE: "${objective.description}" (Bloom Level: ${objective.bloomLevel || 'Apply'})
Objective ID: ${objective.id}

SESSION TRANSCRIPT:
${transcript}

${engagementSummary}

Based ONLY on what the student demonstrated above (not what was taught), did they achieve: "${objective.description}"?

Respond in STRICT JSON format:
{
  "achieved": boolean,
  "confidenceScore": number (0.0-1.0, be strict),
  "evidenceType": "session_completion" | "skill_demonstration" | "partial_mastery",
  "reasoning": "Specific evidence from transcript. Quote key student responses.",
  "misconceptions": ["List any identified misconceptions or gaps"],
  "nextSteps": "What should be taught next to address gaps?",
  "responseMetadata": {
    "turnsMentioningObjective": number,
    "correctionRounds": number,
    "demonstrationClarity": "clear" | "partial" | "unclear"
  }
}`;

      logger.logDebug('ASSESSMENT_AGENT', `Assessing session ${sessionData.sessionId}`, {
        objectiveId: objective.id,
        studentResponses: sessionData.collectedDataPoints.filter(dp => dp.type === 'student_response').length
      });

      const response = await this.aiService.generateContent('gemini-3-flash', [
        { role: 'user', parts: [{ text: userPrompt }] }
      ], {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        temperature: 0.2 // Very strict, deterministic
      });

      const result = JSON.parse(response.text);

      const assessment: AssessmentResult = {
        objectiveId: objective.id,
        achieved: result.achieved,
        confidenceScore: Math.max(0, Math.min(1, result.confidenceScore)), // Clamp 0-1
        evidenceType: result.evidenceType,
        reasoning: result.reasoning,
        misconceptions: result.misconceptions || [],
        nextSteps: result.nextSteps,
        responseMetadata: result.responseMetadata
      };

      logger.logDebug('ASSESSMENT_AGENT', `Assessment complete`, {
        objectiveId: objective.id,
        achieved: assessment.achieved,
        confidence: assessment.confidenceScore
      });

      return assessment;
    } catch (error) {
      logger.logError('ASSESSMENT_AGENT', 'Failed to assess session', {
        sessionId: sessionData.sessionId,
        error: String(error)
      });
      throw error;
    }
  }

  /**
   * Build formatted transcript from session data
   */
  private buildTranscript(sessionData: CollectedSessionData): string {
    const lines: string[] = [];

    for (const dataPoint of sessionData.collectedDataPoints) {
      switch (dataPoint.type) {
        case 'student_response':
          lines.push(`[Turn ${dataPoint.turn}] STUDENT: ${dataPoint.content}`);
          break;
        case 'student_question':
          lines.push(`[Turn ${dataPoint.turn}] STUDENT ASKS: ${dataPoint.content}`);
          break;
        case 'ai_explanation':
          // Include AI explanations for context, but mark as teaching
          lines.push(`[Turn ${dataPoint.turn}] [TUTOR EXPLAINED]: ${dataPoint.content.substring(0, 200)}...`);
          break;
        case 'canvas_interaction':
          lines.push(`[Turn ${dataPoint.turn}] [CANVAS INTERACTION]: ${dataPoint.metadata?.description || 'Geometry/Graph work'}`);
          break;
        case 'tool_call':
          lines.push(`[Turn ${dataPoint.turn}] [TOOL]: ${dataPoint.metadata?.toolName || 'Unknown'}`);
          break;
      }
    }

    return lines.join('\n');
  }

  /**
   * Build engagement summary text
   */
  private buildEngagementSummary(engagement: { totalSeconds: number; activeInteractions: number; contentCoverage: number }): string {
    return `
SESSION ENGAGEMENT:
- Duration: ${engagement.totalSeconds} seconds (${Math.round(engagement.totalSeconds / 60)} minutes)
- Active Interactions: ${engagement.activeInteractions}
- Content Coverage: ${Math.round(engagement.contentCoverage * 100)}%

Note: These metrics indicate effort but do not guarantee mastery. 
Assessment is based on WHAT WAS DEMONSTRATED, not engagement time.`;
  }
}
