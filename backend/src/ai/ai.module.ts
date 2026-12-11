
import { Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { AiService } from './ai.service';
import { SandboxService } from './sandbox.service';
import { SanitizerService } from './sanitizer.service';
import { AiController } from './ai.controller';
import { AiProxyController } from './ai-proxy.controller';
import { AiProxyService } from './ai-proxy.service';
import { MediaController } from './media.controller';
import { BillingModule } from '../billing/billing.module';

@Module({
  imports: [
    BillingModule,
    CacheModule.register({
      ttl: 86400000, // Default 24 hours
      max: 1000, // Max 1000 distinct AI responses in memory
    })
  ],
  controllers: [AiController, AiProxyController, MediaController],
  providers: [AiService, AiProxyService, SandboxService, SanitizerService],
  exports: [AiService],
})
export class AiModule {}
