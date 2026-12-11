
import { Module, MiddlewareConsumer, NestModule, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { validateEnv } from './config/env';

import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { ProgressModule } from './progress/progress.module';
import { TutorModule } from './tutor/tutor.module';
import { CurriculumModule } from './curriculum/curriculum.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { QueueModule } from './queue/queue.module';
import { AiModule } from './ai/ai.module';
import { BillingModule } from './billing/billing.module';
import { MemoryModule } from './memory/memory.module';
import { UploadModule } from './upload/upload.module';
import { HealthModule } from './health/health.module';
import { MathModule } from './math/math.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { AssessmentModule } from './assessment/assessment.module';

import { RateLimitMiddleware } from './common/middleware/rate-limit.middleware';
import { SecurityMiddleware } from './common/middleware/security.middleware';
import { LoggerMiddleware } from './common/middleware/logger.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'client'),
      exclude: ['/api/{*path}'],
    }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 60 }]),
    CacheModule.register({ isGlobal: true, ttl: 60000, max: 1000 }),
    HealthModule,
    PrismaModule,
    AuthModule,
    ProgressModule,
    TutorModule,
    CurriculumModule,
    AnalyticsModule,
    QueueModule,
    AiModule,
    BillingModule,
    MemoryModule,
    UploadModule,
    MathModule,
    IngestionModule,
    AssessmentModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useFactory: () => new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }) },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('{*path}');
    consumer.apply(SecurityMiddleware).forRoutes('{*path}');
    consumer.apply(RateLimitMiddleware).forRoutes('api');
  }
}
