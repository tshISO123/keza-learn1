import { Injectable } from '@nestjs/common';
import { Difficulty } from '../generated/prisma/client';

@Injectable()
export class AdaptiveService {
  
  /**
   * Calculates new mastery score based on previous mastery and recent performance.
   * Uses a weighted moving average approach.
   */
  calculateNewMastery(currentScore: number, performance: number): number {
    const ALPHA = 0.3; // Learning rate (how fast score updates)
    const normalizedPerformance = performance * 100; // Convert 0-1 to 0-100
    
    // Calculate new score
    let newScore = (currentScore * (1 - ALPHA)) + (normalizedPerformance * ALPHA);
    
    // Clamp between 0 and 100
    return Math.min(Math.max(newScore, 0), 100);
  }

  /**
   * Determines the appropriate difficulty level based on mastery score.
   */
  determineDifficulty(masteryScore: number): Difficulty {
    if (masteryScore >= 80) return Difficulty.ADVANCED;
    if (masteryScore >= 40) return Difficulty.INTERMEDIATE;
    return Difficulty.BEGINNER;
  }

  /**
   * Determines Competency Status string based on performance score.
   */
  determineCompetencyStatus(score: number): 'Not Attempted' | 'Attempted' | 'Developing' | 'Achieved' | 'Mastered' {
    if (score < 0.2) return 'Attempted';
    if (score < 0.5) return 'Developing';
    if (score < 0.8) return 'Achieved';
    return 'Mastered';
  }

  /**
   * Recommend the next best action/lesson based on stats.
   */
  getRecommendation(topicId: string, masteryScore: number, misconceptions: string[]) {
    const difficulty = this.determineDifficulty(masteryScore);

    if (misconceptions.length > 0) {
      return {
        type: 'REMEDIATION',
        reason: 'Detected Misconceptions',
        focus: misconceptions[0], // Focus on the first active misconception
        difficulty: Difficulty.BEGINNER // Drop difficulty to explain basics
      };
    }

    if (difficulty === Difficulty.ADVANCED && masteryScore > 95) {
      return {
        type: 'ENRICHMENT',
        reason: 'Mastery Achieved',
        focus: 'Real-world application or next topic',
        difficulty: Difficulty.ADVANCED
      };
    }

    return {
      type: 'PRACTICE',
      reason: 'Skill Building',
      focus: 'General Practice',
      difficulty: difficulty
    };
  }
}