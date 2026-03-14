
import { Injectable, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BillingService {
  private readonly logger = new Logger(BillingService.name);
  // Simulating a monthly budget in tokens (e.g., 10M tokens)
  private readonly MONTHLY_QUOTA = 10000000;

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private prisma: PrismaService
  ) {}

  async checkQuota(orgId: string): Promise<boolean> {
    if (!orgId) return true; // Allow free usage for unlinked users (limited elsewhere)

    // 1. Check Redis Cache first for speed
    const key = `quota:${orgId}`;
    const usage = await this.cacheManager.get<number>(key);
    
    if (usage !== undefined && usage >= this.MONTHLY_QUOTA) {
      this.logger.warn(`Organization ${orgId} has exceeded its AI quota (Cache Hit).`);
      return false;
    }

    // 2. Check Database (Source of Truth)
    // Cast prisma to any to access Organization model
    const org = await (this.prisma as any).organization.findUnique({
        where: { id: orgId },
        select: { creditsBalance: true }
    });

    if (org && org.creditsBalance <= 0) {
        this.logger.warn(`Organization ${orgId} has 0 credits remaining.`);
        return false;
    }

    return true;
  }

  async recordUsage(orgId: string, model: string, inputChars: number, outputChars: number) {
    if (!orgId) return; // Free tier user

    const key = `quota:${orgId}`;
    // Cost Logic: 4 chars ~= 1 token. 
    // Pro models cost 10x more than Flash.
    const multiplier = model.includes('pro') ? 10 : 1;
    const tokens = Math.ceil((inputChars + outputChars) / 4) * multiplier;
    
    // Update Cache
    const current = await this.cacheManager.get<number>(key) || 0;
    await this.cacheManager.set(key, current + tokens, 0); 

    this.logger.log(`[Billing] Org: ${orgId} | Model: ${model} | Cost: ${tokens} credits`);

    // Async DB Sync (Don't block the AI response)
    this.syncToDatabase(orgId, tokens);
  }

  private async syncToDatabase(orgId: string, tokensToDeduct: number) {
      try {
          await (this.prisma as any).organization.update({
              where: { id: orgId },
              data: {
                  creditsBalance: { decrement: tokensToDeduct }
              }
          });
      } catch (e) {
          this.logger.error(`Failed to sync billing to DB for ${orgId}`, e);
      }
  }

  async getUsageStats(orgId: string) {
    const org = await (this.prisma as any).organization.findUnique({ where: { id: orgId } });
    const usage = this.MONTHLY_QUOTA - (org?.creditsBalance || 0);
    
    return {
      usage,
      limit: this.MONTHLY_QUOTA,
      remaining: org?.creditsBalance || 0,
      percent: (usage / this.MONTHLY_QUOTA) * 100
    };
  }
}
