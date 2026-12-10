import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * QuizManagementService - CRUD and Lifecycle Management
 * 
 * Handles:
 * - Creating/editing/deleting quizzes
 * - Publishing quizzes to students
 * - Archiving old quizzes
 * - Fetching quizzes for students
 */
@Injectable()
export class QuizManagementService {
  private readonly logger = new Logger(QuizManagementService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * List all quizzes for a course (both draft and published)
   */
  async getQuizzesForCourse(courseId: string, organizationId?: string | null, filters?: { status?: string }) {
    return await (this.prisma as any).quiz.findMany({
      where: {
        courseId,
        ...(organizationId ? { organizationId } : {}),
        status: filters?.status || undefined
      },
      include: { questions: true },
      orderBy: { createdAt: 'desc' }
    });
  }

  /**
   * Get single quiz details (for student taking quiz)
   * - Should NOT include answer keys
   */
  async getQuizForStudent(quizId: string, organizationId?: string | null) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          select: {
            id: true,
            questionIndex: true,
            question: true,
            type: true,
            options: true,
            marks: true
            // NOTE: NOT selecting correctAnswer - student shouldn't see it yet
          },
          orderBy: { questionIndex: 'asc' }
        }
      }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (quiz.status !== 'published') {
      throw new HttpException(
        'Quiz is not available yet',
        HttpStatus.FORBIDDEN
      );
    }

    return quiz;
  }

  /**
   * Get quiz with answer key (for teacher or grading)
   */
  async getQuizWithAnswers(quizId: string, teacherId?: string, organizationId?: string | null) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          orderBy: { questionIndex: 'asc' }
        }
      }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    // Verify teacher ownership (optional, for security)
    if (teacherId && quiz.teacherId !== teacherId) {
      throw new HttpException(
        'Unauthorized access to quiz',
        HttpStatus.FORBIDDEN
      );
    }

    return quiz;
  }

  /**
   * Update quiz (only possible if status is 'draft')
   */
  async updateQuiz(
    quizId: string,
    teacherId: string,
    updates: {
      title?: string;
      description?: string;
      questions?: any[];
    },
    organizationId?: string | null
  ) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (quiz.teacherId !== teacherId) {
      throw new HttpException(
        'Only quiz creator can edit',
        HttpStatus.FORBIDDEN
      );
    }

    if (quiz.status !== 'draft') {
      throw new HttpException(
        'Cannot edit published quiz. Create a new version or archive the old one.',
        HttpStatus.BAD_REQUEST
      );
    }

    // If updating questions, recalculate totalMarks
    let totalMarks = quiz.totalMarks;
    if (updates.questions) {
      totalMarks = updates.questions.reduce(
        (sum: number, q: any) => sum + (q.marks || 2),
        0
      );

      // Delete old questions and create new ones
      await (this.prisma as any).quizQuestion.deleteMany({
        where: { quizId }
      });

      await (this.prisma as any).quizQuestion.createMany({
        data: updates.questions.map((q: any, idx: number) => ({
          quizId,
          questionIndex: idx,
          question: q.question,
          type: q.type,
          options: q.options || [],
          correctAnswer: q.correctAnswer || q.answer || '',
          marks: q.marks || 2,
          explanation: q.explanation || null
        }))
      });
    }

    return await (this.prisma as any).quiz.update({
      where: { id: quizId },
      data: {
        title: updates.title,
        description: updates.description,
        totalMarks: updates.questions ? totalMarks : undefined,
        updatedAt: new Date()
      },
      include: { questions: true }
    });
  }

  /**
   * Publish quiz (makes it visible to students)
   */
  async publishQuiz(quizId: string, teacherId: string, organizationId?: string | null) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (quiz.teacherId !== teacherId) {
      throw new HttpException(
        'Only quiz creator can publish',
        HttpStatus.FORBIDDEN
      );
    }

    if (quiz.status !== 'draft') {
      throw new HttpException(
        'Quiz is already published',
        HttpStatus.BAD_REQUEST
      );
    }

    return await (this.prisma as any).quiz.update({
      where: { id: quizId },
      data: {
        status: 'published',
        publishedAt: new Date()
      },
      include: { questions: true }
    });
  }

  /**
   * Archive quiz (stops new attempts but keeps data)
   */
  async archiveQuiz(quizId: string, teacherId: string, organizationId?: string | null) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (quiz.teacherId !== teacherId) {
      throw new HttpException(
        'Only quiz creator can archive',
        HttpStatus.FORBIDDEN
      );
    }

    return await (this.prisma as any).quiz.update({
      where: { id: quizId },
      data: { status: 'archived' }
    });
  }

  /**
   * Delete quiz (completely remove)
   * Only possible if no student attempts exist
   */
  async deleteQuiz(quizId: string, teacherId: string, organizationId?: string | null) {
    const quiz = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId }
    });

    if (!quiz) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (quiz.teacherId !== teacherId) {
      throw new HttpException(
        'Only quiz creator can delete',
        HttpStatus.FORBIDDEN
      );
    }

    // Check for existing attempts
    const attemptCount = await (this.prisma as any).quizAttempt.count({
      where: { quizId, ...(organizationId ? { organizationId } : {}) }
    });

    if (attemptCount > 0) {
      throw new HttpException(
        `Cannot delete quiz with ${attemptCount} student attempts. Archive instead.`,
        HttpStatus.BAD_REQUEST
      );
    }

    // Delete questions first (cascade)
    await (this.prisma as any).quizQuestion.deleteMany({
      where: { quizId }
    });

    // Delete quiz
    await (this.prisma as any).quiz.delete({
      where: { id: quizId }
    });

    this.logger.log(`Quiz ${quizId} deleted by teacher ${teacherId}`);
  }

  /**
   * Duplicate quiz (for reuse with slight modifications)
   */
  async duplicateQuiz(quizId: string, teacherId: string, courseId: string, organizationId?: string | null) {
    const original = await (this.prisma as any).quiz.findUnique({
      where: { id: quizId },
      include: { questions: true }
    });

    if (!original) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }
    if (organizationId && original.organizationId && original.organizationId !== organizationId) {
      throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
    }

    if (original.teacherId !== teacherId) {
      throw new HttpException(
        'Only quiz creator can duplicate',
        HttpStatus.FORBIDDEN
      );
    }

    const newQuiz = await (this.prisma as any).quiz.create({
      data: {
        ...(organizationId ? { organizationId } : {}),
        courseId,
        teacherId,
        topic: original.topic,
        grade: original.grade,
        difficulty: original.difficulty,
        title: `${original.title} (Copy)`,
        description: original.description,
        totalMarks: original.totalMarks,
        status: 'draft',
        questions: {
          createMany: {
            data: original.questions.map((q) => ({
              questionIndex: q.questionIndex,
              question: q.question,
              type: q.type,
              options: q.options,
              correctAnswer: q.correctAnswer,
              marks: q.marks,
              explanation: q.explanation
            }))
          }
        }
      },
      include: { questions: true }
    });

    return newQuiz;
  }
}