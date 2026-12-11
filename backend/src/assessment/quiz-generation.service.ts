import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BillingService } from '../billing/billing.service';
import { GoogleGenAI } from '@google/genai';

/**
 * QuizGenerationService - Teacher-Initiated Quiz Generation
 * 
 * ROLE: Generate quizzes ONCE per teacher request
 * - NOT called per-student
 * - Saves cost by creating sharable question sets
 * - Checks cache before calling Gemini API
 * 
 * FLOW:
 * 1. Teacher clicks "Generate Quiz" in dashboard
 * 2. This service generates questions via AI
 * 3. Stores in Quiz table (once, shared)
 * 4. All enrolled students access same quiz
 */
@Injectable()
export class QuizGenerationService {
  private ai: GoogleGenAI;
  private readonly logger = new Logger(QuizGenerationService.name);

  constructor(
    private prisma: PrismaService,
    private billingService: BillingService,
  ) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  /**
   * MAIN ENTRY POINT: Teacher generates a quiz once
   * 
   * @param orgId - Organization ID for billing
   * @param teacherId - Teacher creating the quiz
   * @param courseId - Course to attach quiz to
   * @param input - { topic, grade, difficulty, numQuestions }
   * @returns Created Quiz with questions
   */
  async generateQuiz(
    orgId: string,
    teacherId: string,
    courseId: string,
    input: {
      topic: string;
      grade: string;
      difficulty: string;
      numQuestions: number;
      title?: string;
    }
  ) {
    try {
      // 1. Check quota (once per quiz generation)
      const hasQuota = await this.billingService.checkQuota(orgId);
      if (!hasQuota) {
        throw new HttpException(
          'School AI Credits Exceeded. Contact Administration.',
          HttpStatus.PAYMENT_REQUIRED
        );
      }

      // 2. Check cache first (if similar quiz exists, reuse)
      const cached = await this.searchCachedQuiz(
        input.topic,
        input.grade,
        input.difficulty
      );

      let questions;
      if (cached) {
        this.logger.log(`[Cost Saver] Reusing cached quiz for "${input.topic}"`);
        questions = cached.questions;
        // Increment access count
        await (this.prisma as any).cachedQuiz.update({
          where: { id: cached.id },
          data: { accessCount: { increment: 1 } }
        });
      } else {
        // 3. Cache miss: Generate new questions via AI
        this.logger.log(
          `[Cost Saver] Generating new quiz for "${input.topic}"`
        );
        questions = await this.generateQuestionsViaAI(
          input.topic,
          input.grade,
          input.difficulty,
          input.numQuestions
        );

        // 4. Save to cache for future reuse
        await this.cacheQuiz(
          input.topic,
          input.grade,
          input.difficulty,
          questions
        );
      }

      // 5. Create Quiz record in database
      const quizTitle = input.title || `${input.topic} Quiz`;
      const totalMarks = questions.reduce(
        (sum: number, q: any) => sum + (q.marks || 2),
        0
      );

      const quiz = await (this.prisma as any).quiz.create({
        data: {
          courseId,
          teacherId,
          topic: input.topic,
          grade: input.grade,
          difficulty: input.difficulty,
          title: quizTitle,
          totalMarks,
          status: 'draft', // Teacher can review before publishing
          questions: {
            createMany: {
              data: questions.map((q: any, idx: number) => ({
                questionIndex: idx,
                question: q.question,
                type: q.type,
                options: q.options || [],
                correctAnswer: q.correctAnswer || q.answer || '',
                marks: q.marks || 2,
                explanation: q.explanation || null
              }))
            }
          }
        },
        include: { questions: true }
      });

      // 6. Log activity for audit trail
      this.logger.log(
        `Quiz created: ${quiz.id} by teacher ${teacherId} for course ${courseId}`
      );

      return quiz;
    } catch (error) {
      this.logger.error('Quiz generation failed', error);
      throw error;
    }
  }

  /**
   * Search cached quizzes for similarity
   * Uses vector embedding comparison to find existing quizzes
   */
  private async searchCachedQuiz(
    topic: string,
    grade: string,
    difficulty: string
  ) {
    try {
      // Exact (case-insensitive) topic match for the same grade and difficulty.
      return await this.prisma.cachedQuiz.findFirst({
        where: {
          topic: { equals: topic.trim(), mode: 'insensitive' },
          grade,
          difficulty
        },
        orderBy: { accessCount: 'desc' }
      });
    } catch {
      return null;
    }
  }

  /**
   * Cache quiz questions for reuse
   */
  private async cacheQuiz(
    topic: string,
    grade: string,
    difficulty: string,
    questions: any[]
  ) {
    try {
      // The vector column is filled by AiService when an embedding is available;
      // Prisma's typed client cannot write Unsupported("vector") fields.
      await this.prisma.cachedQuiz.create({
        data: { topic: topic.trim(), grade, difficulty, questions }
      });
    } catch (error) {
      this.logger.warn('Failed to cache quiz', error);
      // Don't fail the whole operation if caching fails
    }
  }

  /**
   * Call Gemini API to generate questions (HAPPENS ONCE PER QUIZ)
   */
  private async generateQuestionsViaAI(
    topic: string,
    grade: string,
    difficulty: string,
    numQuestions: number
  ): Promise<any[]> {
    const prompt = `
Generate ${numQuestions} high-quality exam questions for **KezaLearn** (South African CAPS curriculum).

TOPIC: ${topic}
GRADE: ${grade}
DIFFICULTY: ${difficulty}
CONTEXT: These questions will be used by multiple students, so ensure they are:
- Technically accurate
- Well-structured
- Appropriate for the grade level
- Variety of question types (MCQ and open-ended)

For each question, provide:
- question: The question text (LaTeX math notation: $...$)
- type: "mcq" or "open"
- options: [for MCQ only] Array of 4 options
- correctAnswer: [for MCQ] index (0-3) or [for open] expected answer key
- marks: Points for this question (1-5)
- explanation: Brief explanation of correct answer

OUTPUT: Valid JSON array of question objects.
`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ text: prompt }],
        config: { responseMimeType: 'application/json' }
      });

      const questions = JSON.parse(response.text || '[]');
      return questions;
    } catch (error) {
      this.logger.error('Gemini API call failed', error);
      throw new HttpException(
        'Failed to generate questions. Please try again.',
        HttpStatus.BAD_REQUEST
      );
    }
  }
}