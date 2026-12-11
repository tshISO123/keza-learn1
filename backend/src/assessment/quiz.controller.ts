import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus
} from '@nestjs/common';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { QuizGenerationService } from './quiz-generation.service';
import { QuizGradingService } from './quiz-grading.service';
import { QuizManagementService } from './quiz-management.service';
import { Throttle } from '@nestjs/throttler';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

/**
 * Quiz API Endpoints
 * 
 * Teacher Endpoints:
 * - POST /quizzes → Generate new quiz
 * - GET /quizzes/:courseId → List quizzes
 * - PUT /quizzes/:quizId → Edit draft quiz
 * - POST /quizzes/:quizId/publish → Publish quiz
 * - DELETE /quizzes/:quizId → Delete quiz
 * 
 * Student Endpoints:
 * - GET /quizzes/:quizId → Fetch quiz questions (no answer key)
 * - POST /quizzes/:quizId/submit → Submit answers
 * - GET /quizzes/:quizId/attempts → View attempt history
 */
@Controller('quizzes')
@UseGuards(AtGuard)
export class QuizController {
  constructor(
    private quizGenService: QuizGenerationService,
    private quizGradingService: QuizGradingService,
    private quizManagementService: QuizManagementService
  ) {}

  /**
   * TEACHER: Generate a new quiz (once per topic)
   */
  @Post()
  @Throttle({ default: { limit: 10, ttl: 3600000 } }) // 10 per hour
  @HttpCode(HttpStatus.CREATED)
  async generateQuiz(
    @GetCurrentUser() user: any,
    @GetCurrentUser('sub') userId: string,
    @Body()
    dto: {
      courseId: string;
      topic: string;
      grade: string;
      difficulty: string;
      numQuestions?: number;
      title?: string;
    }
  ) {
    return await this.quizGenService.generateQuiz(
      resolveOrganizationId(user, 'free-tier') || 'free-tier',
      userId,
      dto.courseId,
      {
        topic: dto.topic,
        grade: dto.grade,
        difficulty: dto.difficulty,
        numQuestions: dto.numQuestions || 5,
        title: dto.title
      }
    );
  }

  /**
   * TEACHER: List quizzes for a course
   */
  @Get('course/:courseId')
  async getQuizzesForCourse(
    @Param('courseId') courseId: string,
    @GetCurrentUser() user: any
  ) {
    // TODO: Verify user is teacher or admin for this course
    return await this.quizManagementService.getQuizzesForCourse(courseId, resolveOrganizationId(user));
  }

  /**
   * STUDENT: Fetch quiz (no answer key)
   */
  @Get(':quizId')
  @HttpCode(HttpStatus.OK)
  async getQuiz(@Param('quizId') quizId: string, @GetCurrentUser() user: any) {
    return await this.quizManagementService.getQuizForStudent(quizId, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Update quiz (draft only)
   */
  @Put(':quizId')
  @HttpCode(HttpStatus.OK)
  async updateQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any,
    @Body()
    dto: {
      title?: string;
      description?: string;
      questions?: any[];
    }
  ) {
    return await this.quizManagementService.updateQuiz(quizId, user.sub, dto, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Publish quiz to students
   */
  @Post(':quizId/publish')
  @HttpCode(HttpStatus.OK)
  async publishQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any
  ) {
    return await this.quizManagementService.publishQuiz(quizId, user.sub, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Archive quiz (stop new attempts)
   */
  @Post(':quizId/archive')
  @HttpCode(HttpStatus.OK)
  async archiveQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any
  ) {
    return await this.quizManagementService.archiveQuiz(quizId, user.sub, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Delete quiz (if no attempts)
   */
  @Delete(':quizId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any
  ) {
    await this.quizManagementService.deleteQuiz(quizId, user.sub, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Duplicate quiz
   */
  @Post(':quizId/duplicate')
  @HttpCode(HttpStatus.CREATED)
  async duplicateQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any,
    @Body() dto: { courseId: string }
  ) {
    return await this.quizManagementService.duplicateQuiz(
      quizId,
      user.sub,
      dto.courseId,
      resolveOrganizationId(user)
    );
  }

  /**
   * STUDENT: Submit quiz answers for grading
   */
  @Post(':quizId/submit')
  @Throttle({ default: { limit: 20, ttl: 3600000 } }) // Rate limit submissions
  @HttpCode(HttpStatus.CREATED)
  async submitQuiz(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any,
    @Body() dto: { courseId: string; answers: Record<number, string> }
  ) {
    // AI grades the submission
    const result = await this.quizGradingService.gradeQuizSubmission(
      quizId,
      user.sub,
      dto.courseId,
      dto.answers,
      resolveOrganizationId(user)
    );

    return result;
  }

  /**
   * STUDENT: Get my attempts on this quiz
   */
  @Get(':quizId/my-attempts')
  @HttpCode(HttpStatus.OK)
  async getMyAttempts(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any
  ) {
    return await this.quizGradingService.getStudentAttempts(quizId, user.sub, resolveOrganizationId(user));
  }

  /**
   * TEACHER: Get class performance on quiz
   */
  @Get(':quizId/class-performance')
  @HttpCode(HttpStatus.OK)
  async getClassPerformance(
    @Param('quizId') quizId: string,
    @GetCurrentUser() user: any
  ) {
    // TODO: Verify user is teacher for the quiz's course
    return await this.quizGradingService.getQuizClassPerformance(quizId, resolveOrganizationId(user));
  }
}
