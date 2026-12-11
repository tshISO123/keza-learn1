
import { Injectable, HttpException, HttpStatus, Logger, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { GoogleGenAI, GenerateContentResponse } from '@google/genai';
import { BillingService } from '../billing/billing.service';
import { SandboxService } from './sandbox.service';
import { SanitizerService } from './sanitizer.service';
import { PrismaService } from '../prisma/prisma.service';
import * as crypto from 'crypto';

export const EMBEDDING_MODEL = 'gemini-embedding-001';
export const EMBEDDING_DIMENSIONS = 768;

@Injectable()
export class AiService {
  private ai: GoogleGenAI;
  private readonly logger = new Logger(AiService.name);
  private readonly DEFAULT_TTL = 86400000; // 24 Hours

  constructor(
    private billingService: BillingService,
    private sandboxService: SandboxService,
    private sanitizer: SanitizerService,
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  // --- NEW: COST-SAVING QUIZ ENGINE ---
  /**
   * Generates a quiz but checks the Vector Database first.
   * If a quiz on this topic/grade exists with >95% similarity, returns that instead of paying for Gemini.
   */
  async generateCachedQuiz(orgId: string, userId: string, topic: string, grade: string, difficulty: string) {
      // 1. Generate Embedding for the request (Low cost)
      const queryText = `Quiz: ${topic} Grade ${grade} ${difficulty}`;
      const embedding = await this.getEmbedding(queryText);

      // 2. Search Vector DB for cached quizzes
      // Note: We use a high threshold (0.05 distance) because we want near-exact matches on topic
      const cached = await this.searchCachedQuizzes(embedding, 0.05, grade, difficulty);

      if (cached) {
          this.logger.log(`[Cost Saver] Serving cached quiz for "${topic}"`);
          return cached.questions;
      }

      // 3. Cache Miss: Pay for Generation
      this.logger.log(`[Cost Saver] Cache miss for "${topic}". Generating via Gemini...`);
      
      const prompt = `Generate 5 multiple choice questions for Grade ${grade} students on "${topic}". 
      Difficulty: ${difficulty}. 
      Format: JSON array of objects { "question": string, "options": string[], "correctAnswer": string, "marks": number }.`;

      const response = await this.generateSafeResponse(
          orgId, userId, 'gemini-3-flash-preview', 
          { responseMimeType: 'application/json' }, 
          [], prompt
      );

      const questions = JSON.parse(response.text || "[]");

      // 4. Save to Vector Store for future savings
      if (questions.length > 0) {
          await this.saveQuizToCache(topic, grade, difficulty, embedding, questions);
      }

      return questions;
  }

  /** Nearest cached quiz for the same grade and difficulty, if similar enough. */
  private async searchCachedQuizzes(vector: number[], threshold: number, grade: string, difficulty: string) {
      if (!vector.length) return null;
      try {
          const vectorStr = `[${vector.join(',')}]`;
          const minScore = 1 - threshold;
          const result = await this.prisma.$queryRaw<{ questions: any; score: number }[]>`
              SELECT questions, 1 - (embedding <=> ${vectorStr}::vector) AS score
              FROM "CachedQuiz"
              WHERE embedding IS NOT NULL
                AND grade = ${grade}
                AND difficulty = ${difficulty}
                AND 1 - (embedding <=> ${vectorStr}::vector) > ${minScore}
              ORDER BY embedding <=> ${vectorStr}::vector
              LIMIT 1`;
          return result[0] || null;
      } catch (e) {
          this.logger.warn(`Cached quiz search failed: ${(e as Error).message}`);
          return null;
      }
  }

  private async saveQuizToCache(topic: string, grade: string, difficulty: string, vector: number[], questions: any) {
      if (!vector.length) return;
      try {
          const vectorStr = `[${vector.join(',')}]`;
          await this.prisma.$executeRaw`
              INSERT INTO "CachedQuiz" ("id", "topic", "grade", "difficulty", "embedding", "questions", "updatedAt")
              VALUES (gen_random_uuid(), ${topic}, ${grade}, ${difficulty}, ${vectorStr}::vector, ${JSON.stringify(questions)}::jsonb, now())`;
      } catch (e) {
          this.logger.error(`Failed to cache quiz: ${(e as Error).message}`);
      }
  }

  // --- EXISTING METHODS (ENHANCED) ---

  /**
   * Generates a safe AI response with caching.
   * @param bypassCache Set to true for 'Regenerate' actions.
   */
  async generateSafeResponse(
    orgId: string, 
    userId: string,
    model: string, 
    config: any, 
    history: any[], 
    message: string,
    bypassCache: boolean = false
  ): Promise<GenerateContentResponse> {
    
    // 1. BILLING CHECK
    const hasQuota = await this.billingService.checkQuota(orgId);
    if (!hasQuota) {
        throw new HttpException('School AI Credits Exceeded. Contact Administration.', HttpStatus.PAYMENT_REQUIRED);
    }

    const redactedMessage = this.sanitizer.redact(this.sanitizer.sanitizeInput(message));
    const fingerprint = this.generateFingerprint(userId, model, config, history, redactedMessage);

    if (bypassCache) {
        this.logger.log(`[AI Cache] Bypassing cache for user ${userId} (User requested refresh)`);
        await this.cacheManager.del(fingerprint);
    }

    return this.withCache(fingerprint, async () => {
        const chat = this.ai.chats.create({ model, history, config });
        const result = await chat.sendMessage({ message: redactedMessage });
        
        // 2. BILLING RECORD
        this.billingService.recordUsage(orgId, model, redactedMessage.length, (result.text || '').length);

        if (result.functionCalls) {
            for (const call of result.functionCalls) {
                this.sandboxService.validateToolCall(call.name, call.args);
            }
        }

        return result;
    });
  }

  /**
   * Generic Caching Wrapper
   */
  private async withCache<T>(key: string, factory: () => Promise<T>): Promise<T> {
      const cached = await this.cacheManager.get<T>(key);
      if (cached) {
          this.logger.log(`[AI Cache] HIT: ${key.substring(0, 8)}...`);
          return cached;
      }

      const result = await factory();
      await this.cacheManager.set(key, result, this.DEFAULT_TTL);
      return result;
  }

  /**
   * Manual Cache Invalidation
   */
  async clearUserCache(userId: string) {
    this.logger.log(`[AI Cache] Invalidating all cached intents for user: ${userId}`);
    const versionKey = `user_cache_version:${userId}`;
    const currentVersion = await this.cacheManager.get<number>(versionKey) || 0;
    await this.cacheManager.set(versionKey, currentVersion + 1, 0);
  }

  private generateFingerprint(userId: string, model: string, config: any, history: any[], message: string): string {
      const payload = {
          userId,
          model,
          message: message.trim().toLowerCase(),
          systemInstruction: config.systemInstruction || '',
          tools: config.tools || [],
          history: history.slice(-2).map(h => ({ role: h.role, text: h.parts?.[0]?.text || '' }))
      };

      return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  async getEmbedding(text: string): Promise<number[]> {
    try {
        // 768 dimensions to match the vector(768) columns in the schema.
        const response = await this.ai.models.embedContent({
            model: EMBEDDING_MODEL,
            contents: [{ parts: [{ text: this.sanitizer.redact(text) }] }],
            config: { outputDimensionality: EMBEDDING_DIMENSIONS },
        } as any);
        return (response as any).embeddings?.[0]?.values || [];
    } catch (e) {
        this.logger.warn(`Embedding failed; semantic features skipped: ${(e as Error).message}`);
        return [];
    }
  }
}
