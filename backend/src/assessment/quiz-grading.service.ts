import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { GoogleGenAI } from '@google/genai';
import { AssessmentResult, BloomLevel, QuizQuestion } from '../../../types';

@Injectable()
export class QuizGradingService {
  private ai: GoogleGenAI;
  private readonly logger = new Logger(QuizGradingService.name);

  constructor(private prisma: PrismaService) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  async gradeQuizSubmission(
    quizId: string,
    studentId: string,
    courseId: string,
    answers: Record<number, string>,
    organizationId?: string | null
  ): Promise<AssessmentResult> {
    try {
      const quiz = await (this.prisma as any).quiz.findUnique({
        where: { id: quizId },
        include: { questions: { orderBy: { questionIndex: 'asc' } } }
      });

      if (!quiz) {
        throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
      }
      if (organizationId && quiz.organizationId && quiz.organizationId !== organizationId) {
        throw new HttpException('Quiz not found', HttpStatus.NOT_FOUND);
      }

      const attempt = await (this.prisma as any).quizAttempt.create({
        data: {
          quizId,
          studentId,
          courseId,
          answers,
          ...(organizationId ? { organizationId } : {}),
          totalMarks: quiz.totalMarks,
          gradeStatus: 'pending'
        }
      });

      const result = await this.evaluateAnswersWithAI(
        quiz.grade,
        quiz.topic,
        quiz.questions,
        answers
      );

      await (this.prisma as any).quizAttempt.update({
        where: { id: attempt.id },
        data: {
          gradeStatus: 'graded',
          studentMarks: result.studentMarks,
          score: (result.studentMarks / result.totalMarks) * 100,
          feedback: result.feedback,
          questionFeedback: result.questionFeedback,
          gradedAt: new Date()
        }
      });

      return result;
    } catch (error) {
      this.logger.error('Quiz grading failed', error);
      throw error;
    }
  }

  async getStudentAttempts(quizId: string, studentId: string, organizationId?: string | null) {
    return await (this.prisma as any).quizAttempt.findMany({
      where: { quizId, studentId, ...(organizationId ? { organizationId } : {}) },
      orderBy: { submittedAt: 'desc' }
    });
  }

  async getQuizClassPerformance(quizId: string, organizationId?: string | null) {
    const attempts = await (this.prisma as any).quizAttempt.findMany({
      where: { quizId, gradeStatus: 'graded', ...(organizationId ? { organizationId } : {}) }
    });

    const scores = attempts.map(a => a.score);
    const stats = {
      totalAttempts: attempts.length,
      averageScore: scores.length > 0 ? scores.reduce((a, b) => a + b) / scores.length : 0,
      highestScore: Math.max(...scores),
      lowestScore: Math.min(...scores),
      passRate: attempts.filter(a => a.score >= 50).length / attempts.length
    };

    return { stats, attempts };
  }

  private async evaluateAnswersWithAI(
    grade: string,
    topic: string,
    questions: any[],
    studentAnswers: Record<number, string>
  ): Promise<AssessmentResult> {
    const questionsText = questions
      .map(
        (q, idx) => `
Question ${idx + 1} (${q.marks} marks): ${q.question}
Type: ${q.type}
${q.type === 'mcq' ? `Options: ${q.options.join(', ')}` : ''}
Correct Answer: ${q.correctAnswer}
Objective ID: ${q.linkedObjectiveId || 'N/A'}
Student Answer: ${studentAnswers[idx] || '[No answer provided]'}
`
      )
      .join('\n');

    const prompt = `
You are a **KezaLearn Senior Moderator**.
TASK: Evaluate the student's quiz submission.

GRADE: ${grade}
TOPIC: ${topic}

QUESTIONS:
${questionsText}

INSTRUCTIONS:
1. Determine if answer is correct.
2. Award marks.
3. If the question has an 'Objective ID' and the student answered correctly (full marks), include that ID in the 'achievedObjectiveIds' list.
4. DO NOT invent scores. Strictly strictly sum the marks.

OUTPUT JSON:
{
  "totalScore": number,
  "totalMarks": number,
  "studentMarks": number,
  "feedback": "Overall feedback...",
  "achievedObjectiveIds": ["obj-1", "obj-2"], 
  "questionFeedback": [
    { "index": 0, "score": 2, "feedback": "Correct", "correct": true }
  ]
}
`;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ text: prompt }],
        config: {
          responseMimeType: 'application/json',
          maxOutputTokens: 1000
        }
      });

      const result = JSON.parse(response.text || '{}');

      return {
        totalScore: result.totalScore || 0,
        totalMarks: result.totalMarks || 0,
        studentMarks: result.studentMarks || 0,
        feedback: result.feedback || 'Assessment complete.',
        achievedObjectiveIds: result.achievedObjectiveIds || [],
        questionFeedback: result.questionFeedback || []
      };
    } catch (error) {
      this.logger.error('AI grading failed', error);
      return {
        totalScore: 0,
        totalMarks: 0,
        studentMarks: 0,
        achievedObjectiveIds: [],
        feedback: 'Grading unavailable.',
        questionFeedback: []
      };
    }
  }
}