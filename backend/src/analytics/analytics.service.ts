import { Injectable, Inject, Logger, OnModuleInit } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { SessionStartDto, TutorFeedbackDto } from './dto/analytics.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { AiService } from '../ai/ai.service';
import {
  buildDailyGradeSummary,
  buildDailyStudentSummary,
  dailySummaryCacheKeyForGrade,
  dailySummaryCacheKeyForStudent,
  dailySummaryTtlMs,
  getDayRangeInTimeZone,
  runDailyAssessment
} from './daily-assessment';

@Injectable()
export class AnalyticsService implements OnModuleInit {
  private readonly logger = new Logger(AnalyticsService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    @InjectQueue('analytics') private analyticsQueue: Queue,
    private aiService: AiService,
  ) {}

  onModuleInit() {
    // Not awaited: if Redis is slow or down, the API must still start (readiness reports it).
    void this.ensureDailyAssessmentJob();
  }

  private async ensureDailyAssessmentJob() {
    try {
      const existing = await this.analyticsQueue.getRepeatableJobs();
      const hasDaily = existing.some(job => job.name === 'daily_assessment');
      if (hasDaily) return;

      await this.analyticsQueue.add(
        'daily_assessment',
        {},
        {
          jobId: 'daily_assessment',
          repeat: { pattern: '0 0 * * *', tz: 'Africa/Johannesburg' }
        }
      );
    } catch (error: any) {
      this.logger.warn(`Failed to schedule daily assessment job: ${error?.message || error}`);
    }
  }

  // --- Background Jobs ---

  async triggerSchoolReportGeneration(data: any) {
    const job = await this.analyticsQueue.add('generate_school_report', data);
    return { jobId: job.id, status: 'queued', message: 'Report generation started in background' };
  }

  async queueDailyAssessment(data: { date?: string; grade?: string; studentId?: string }, organizationId?: string | null) {
    const job = await this.analyticsQueue.add('daily_assessment', data, {
      removeOnComplete: { age: 86400, count: 50 },
      removeOnFail: { age: 86400, count: 50 }
    });

    return { jobId: job.id, status: 'queued', message: 'Daily assessment queued' };
  }

  async getDailyStudentSummary(studentId: string, date?: string, organizationId?: string | null) {
    const { dateKey, start, end } = getDayRangeInTimeZone(date, 'Africa/Johannesburg');
    const cacheKey = `daily_summary:student:${organizationId ?? 'global'}:${studentId}:${dateKey}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    try {
      const stored = organizationId
        ? await (this.prisma as any).dailyStudentSummary.findFirst({ where: { organizationId, studentId, dateKey } })
        : await (this.prisma as any).dailyStudentSummary.findFirst({ where: { studentId, dateKey } });
      if (stored) {
        const summary = {
          organizationId: stored.organizationId,
          dateKey: stored.dateKey,
          studentId: stored.studentId,
          grade: stored.grade,
          masteryScore: stored.mastery,
          skills: stored.skills,
          stats: stored.stats,
          summary: stored.summary,
          createdAt: stored.createdAt,
          updatedAt: stored.updatedAt
        };
        await this.cacheManager.set(cacheKey, summary, dailySummaryTtlMs());
        return summary;
      }
    } catch {
      // Ignore DB lookup failures and compute fresh.
    }

    const summary = await buildDailyStudentSummary(this.prisma, this.aiService, {
      studentId,
      dateKey,
      start,
      end,
      organizationId
    });

    await this.cacheManager.set(cacheKey, summary, dailySummaryTtlMs());
    return summary;
  }

  async getDailyGradeSummary(grade: string, date?: string, organizationId?: string | null) {
    const { dateKey, start, end } = getDayRangeInTimeZone(date, 'Africa/Johannesburg');
    const cacheKey = `daily_summary:grade:${organizationId ?? 'global'}:${grade}:${dateKey}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    try {
      const stored = organizationId
        ? await (this.prisma as any).dailyGradeSummary.findFirst({ where: { organizationId, grade, dateKey } })
        : await (this.prisma as any).dailyGradeSummary.findFirst({ where: { grade, dateKey } });
      if (stored) {
        const summary = {
          organizationId: stored.organizationId,
          dateKey: stored.dateKey,
          grade: stored.grade,
          stats: stored.stats,
          summary: stored.summary,
          createdAt: stored.createdAt,
          updatedAt: stored.updatedAt
        };
        await this.cacheManager.set(cacheKey, summary, dailySummaryTtlMs());
        return summary;
      }
    } catch {
      // Ignore DB lookup failures and compute fresh.
    }

    const summary = await buildDailyGradeSummary(this.prisma, this.aiService, {
      grade,
      dateKey,
      start,
      end,
      organizationId
    });

    await this.cacheManager.set(cacheKey, summary, dailySummaryTtlMs());
    return summary;
  }

  async runDailyAssessmentNow(options: { date?: string; grade?: string; studentId?: string }, organizationId?: string | null) {
    return runDailyAssessment(this.prisma, this.aiService, this.cacheManager, {
      ...options,
      timeZone: 'Africa/Johannesburg',
      organizationId
    });
  }

  async analyzeSessionDeeply(sessionId: string) {
      // Trigger advanced async analysis (e.g., sentiment, engagement scoring)
      await this.analyticsQueue.add('analyze_session_deep', { sessionId });
  }

  // --- Student Metrics ---

  async getStudentImprovementHistory(userId: string, organizationId?: string | null) {
    // FIX: Cast prisma to any to access 'lessonCompletion' property
    const history = await (this.prisma as any).lessonCompletion.findMany({
      where: { userId, ...(organizationId ? { organizationId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50, 
      select: {
        score: true,
        createdAt: true,
        topicId: true,
      }
    });

    return history.reverse().map(h => ({
      date: h.createdAt,
      score: h.score * 100,
      topic: h.topicId
    }));
  }

  async getLearningTimeDistribution(userId: string, organizationId?: string | null) {
    // FIX: Cast prisma to any to access 'learningSession' property
    const sessions = await (this.prisma as any).learningSession.groupBy({
      by: ['topicId'],
      where: { userId, endTime: { not: null }, ...(organizationId ? { organizationId } : {}) },
      _sum: { duration: true }
    });

    return sessions.map(s => ({
      topic: s.topicId || 'General',
      minutes: Math.round((s._sum.duration || 0) / 60)
    }));
  }

  // --- Class/Admin Metrics ---

  async getClassInsights(grade: string, organizationId?: string | null) {
    const cacheKey = `class_insights_${organizationId ?? 'global'}_${grade}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) return cached;

    // FIX: Cast prisma to any to access 'user' property
    const students = await (this.prisma as any).user.findMany({
      where: { role: 'STUDENT', grade, ...(organizationId ? { organizationId } : {}) },
      select: { id: true, name: true }
    });
    
    const studentIds = students.map(s => s.id);
    if (studentIds.length === 0) {
        const emptyResult = { topicDifficulty: [], commonMisconceptions: [], strugglingStudents: [] };
        await this.cacheManager.set(cacheKey, emptyResult, 300000);
        return emptyResult;
    }

    // FIX: Cast prisma to any to access 'topicMastery' property
    const masteryStats = await (this.prisma as any).topicMastery.groupBy({
      by: ['topicId'],
      where: { userId: { in: studentIds }, ...(organizationId ? { organizationId } : {}) },
      _avg: { score: true },
    });

    // FIX: Cast prisma to any to access 'studentMisconception' property
    const topMisconceptions = await (this.prisma as any).studentMisconception.groupBy({
      by: ['concept'],
      where: { userId: { in: studentIds }, ...(organizationId ? { organizationId } : {}) },
      _count: { concept: true },
      orderBy: { _count: { concept: 'desc' } },
      take: 5
    });

    // FIX: Cast prisma to any to access 'topicMastery' property
    const strugglingStats = await (this.prisma as any).topicMastery.groupBy({
        by: ['userId'],
        where: { userId: { in: studentIds }, ...(organizationId ? { organizationId } : {}) },
        _avg: { score: true },
        having: { score: { _avg: { lt: 0.5 } } }
    });

    const strugglingStudents = strugglingStats.map(stat => {
        const student = students.find(s => s.id === stat.userId);
        return { name: student?.name || 'Unknown', average: stat._avg.score || 0 };
    });

    const result = {
      topicDifficulty: masteryStats.map(m => ({ 
        topic: m.topicId, 
        avgScore: Math.round((m._avg.score || 0) * 100) 
      })),
      commonMisconceptions: topMisconceptions.map(m => ({
        concept: m.concept,
        count: m._count.concept
      })),
      strugglingStudents
    };

    await this.cacheManager.set(cacheKey, result, 300000);

    return result;
  }

  async getTutorQualityStats(organizationId?: string | null) {
    const key = `tutor_quality_stats_${organizationId ?? 'global'}`;
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    // FIX: Cast prisma to any to access 'tutorFeedback' property
    const ratings = await (this.prisma as any).tutorFeedback.aggregate({
        _avg: { rating: true },
      _count: true,
      ...(organizationId ? { where: { organizationId } } : {})
    });

    // FIX: Cast prisma to any to access 'tutorFeedback' property
    const negativeFeedback = await (this.prisma as any).tutorFeedback.findMany({
        where: { rating: { lte: 3 }, ...(organizationId ? { organizationId } : {}) },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { message: true } 
    });

    const result = {
        averageRating: ratings._avg.rating || 0,
        totalFeedbackCount: ratings._count,
        recentIssues: negativeFeedback.map(f => ({
            rating: f.rating,
            comment: f.comment,
            botResponse: f.message?.content
        }))
    };

    await this.cacheManager.set(key, result, 600000); 
    return result;
  }

  // --- Session Tracking ---

  async startSession(userId: string, dto: SessionStartDto, organizationId?: string | null) {
    // FIX: Cast prisma to any to access 'learningSession' property
    return (this.prisma as any).learningSession.create({
      data: {
        userId,
        topicId: dto.topicId,
        startTime: new Date(),
        ...(organizationId ? { organizationId } : {})
      }
    });
  }

  async endSession(sessionId: string, organizationId?: string | null) {
    // FIX: Cast prisma to any to access 'learningSession' property
    const session = await (this.prisma as any).learningSession.findFirst({ where: { id: sessionId, ...(organizationId ? { organizationId } : {}) } });
    if (!session) return null;

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - new Date(session.startTime).getTime()) / 1000);

    // FIX: Cast prisma to any to access 'learningSession' property
    const updated = await (this.prisma as any).learningSession.update({
      where: { id: sessionId },
      data: {
        endTime,
        duration
      }
    });

    // Trigger async processing
    this.analyzeSessionDeeply(sessionId);
    
    return updated;
  }

  async logTutorFeedback(userId: string, dto: TutorFeedbackDto, organizationId?: string | null) {
    // FIX: Cast prisma to any to access 'tutorFeedback' property
    return (this.prisma as any).tutorFeedback.create({
        data: {
            userId,
            tutorMessageId: dto.tutorMessageId,
            rating: dto.rating,
            helpful: dto.helpful ?? true,
            comment: dto.comment,
            ...(organizationId ? { organizationId } : {})
        }
    });
  }
}