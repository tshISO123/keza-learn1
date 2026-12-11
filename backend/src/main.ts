import 'reflect-metadata';
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { validateEnv } from './config/env';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const env = validateEnv(); // throws (and the process exits) on bad config

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: true });

  // Behind a reverse proxy / load balancer, trust X-Forwarded-* for client IPs (rate limiting).
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '2mb' });
  app.setGlobalPrefix('api');

  const allowedOrigins = env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean);
  app.enableCors({
    origin: (origin, cb) => {
      // Same-origin and non-browser requests have no Origin header.
      // Disallowed origins get no CORS headers, so the browser blocks the response.
      return cb(null, !origin || allowedOrigins.includes(origin));
    },
    credentials: true,
  });

  // Drain connections on SIGTERM (containers, orchestrators).
  app.enableShutdownHooks();

  await app.listen(env.PORT);
  logger.log(`API listening on port ${env.PORT} (${env.NODE_ENV}). Health: /api/health, readiness: /api/health/ready`);
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
