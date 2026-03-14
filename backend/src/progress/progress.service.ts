import { Injectable, Inject, BadRequestException, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { LogActivityDto } from './dto/progress.dto';
import { AdaptiveService } from './adaptive.service';
import { AiService } from '../ai/ai.service';

@Injectable()
export class ProgressService {
  private readonly logger = new Logger(ProgressService.name);

  constructor(
    private prisma: PrismaService,
    private adaptiveService: AdaptiveService,
    private aiService: AiService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {}

  async getStudentProgress(userId: string) {
    if (!userId) throw new BadRequestException('User ID is required.');
    const key = `student_progress_${userId}`;
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    // FIX: Cast prisma to any to access model properties
    const [progress, mastery, misconceptions] = await Promise.all([
        (this.prisma as any).studentProgress.findUnique({ where: { userId } }),
        (this.prisma as any).topicMastery.findMany({
            where: { userId },
            select: { topicId: true, score: true, difficulty: true }
        }),
        (this.prisma as any).studentMisconception.findMany({
            where: { userId, resolved: false },
            take: 20,
            orderBy: { id: 'desc' }
        })
    ]);

    const result = { ...progress, mastery, misconceptions };
    await this.cacheManager.set(key, result, 60000);
    return result;
  }

  async logActivity(userId: string, dto: LogActivityDto) {
    // FIX: Cast prisma to any to access model properties
    const existingEntry = await (this.prisma as any).lessonCompletion.findUnique({
        where: { idempotencyKey: dto.idempotencyKey }
    });

    if (existingEntry) return { message: 'Already processed', xpEarned: existingEntry.xpEarned };

    // ACTION: Invalidate AI Cache because student state has changed
    await this.aiService.clearUserCache(userId);
    await this.cacheManager.del(`student_progress_${userId}`);

    const xpEarned = Math.floor(dto.score * 100) + 10; 

    return await (this.prisma as any).$transaction(async (tx: any) => {
        await this.updateGamificationStatsInternal(userId, xpEarned, tx);

        await tx.lessonCompletion.create({
          data: { userId, idempotencyKey: dto.idempotencyKey, lessonId: dto.lessonId, topicId: dto.topicId, score: dto.score, xpEarned },
        });

        const updatedMastery = await this.updateTopicMasteryInternal(userId, dto.topicId, dto.score, tx);

        if (dto.misconceptions?.length) {
          await tx.studentMisconception.createMany({
            data: dto.misconceptions.map((c: string) => ({ userId, topicId: dto.topicId, concept: c })),
          });
        }

        return {
          message: 'Activity logged',
          xpEarned,
          newMastery: updatedMastery,
          recommendation: this.adaptiveService.getRecommendation(dto.topicId, updatedMastery.score, dto.misconceptions || []),
        };
    });
  }

  private async updateGamificationStatsInternal(userId: string, xpEarned: number, tx: any) {
    let progress = await tx.studentProgress.findUnique({ where: { userId } });
    if (!progress) progress = await tx.studentProgress.create({ data: { userId } });

    const today = new Date(); today.setHours(0, 0, 0, 0);
    const lastActivity = progress.lastActivityDate ? new Date(progress.lastActivityDate) : null;
    if (lastActivity) lastActivity.setHours(0, 0, 0, 0);

    let streak = progress.currentStreak;
    if (lastActivity) {
      const diffDays = Math.ceil(Math.abs(today.getTime() - lastActivity.getTime()) / (1000 * 60 * 60 * 24)); 
      if (diffDays === 1) streak += 1;
      else if (diffDays > 1) streak = 1;
    } else streak = 1;

    await tx.studentProgress.update({
      where: { userId },
      data: {
        xp: progress.xp + xpEarned,
        level: Math.floor((progress.xp + xpEarned) / 1000) + 1,
        currentStreak: streak,
        longestStreak: Math.max(streak, progress.longestStreak),
        lastActivityDate: new Date(),
        completedLessonsCount: { increment: 1 },
      },
    });
  }

  private async updateTopicMasteryInternal(userId: string, topicId: string, performance: number, tx: any) {
    const existing = await tx.topicMastery.findUnique({ where: { userId_topicId: { userId, topicId } } });
    const currentScore = existing ? existing.score : 0;
    const newScore = this.adaptiveService.calculateNewMastery(currentScore, performance);

    return tx.topicMastery.upsert({
      where: { userId_topicId: { userId, topicId } },
      update: { score: newScore, difficulty: this.adaptiveService.determineDifficulty(newScore), lastPracticed: new Date() },
      create: { userId, topicId, score: newScore, difficulty: this.adaptiveService.determineDifficulty(newScore) },
    });
  }
}