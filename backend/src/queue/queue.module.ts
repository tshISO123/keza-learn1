
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AnalyticsProcessor } from './processors/analytics.processor';
import { ConfigService } from '@nestjs/config';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    AiModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST') || 'localhost',
          port: config.get('REDIS_PORT') ? parseInt(config.get('REDIS_PORT')) : 6379,
        },
      }),
    }),
    BullModule.registerQueue({
      name: 'analytics',
    }),
  ],
  providers: [AnalyticsProcessor],
  exports: [BullModule],
})
export class QueueModule {}
