
import { Module } from '@nestjs/common';
import { QuizController } from './quiz.controller';
import { QuizGenerationService } from './quiz-generation.service';
import { QuizGradingService } from './quiz-grading.service';
import { QuizManagementService } from './quiz-management.service';

/**
 * Assessment Module
 * 
 * Handles all quiz-related functionality:
 * - Teacher quiz generation (once per topic)
 * - Student quiz taking
 * - AI grading (marking only, no generation)
 * - Quiz management (CRUD, publish, archive)
 */
@Module({
  controllers: [QuizController],
  providers: [
    QuizGenerationService,
    QuizGradingService,
    QuizManagementService
  ],
  exports: [QuizGenerationService, QuizGradingService, QuizManagementService]
})
export class AssessmentModule {}
