
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  
  // Set global prefix for all controllers to /api
  app.setGlobalPrefix('api');
  
  // Global Validation
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }));

  // Enable CORS for development (in production, restrict origin via config)
  app.enableCors();

  // --- SCALABILITY: Graceful Shutdown ---
  // Essential for Kubernetes/Docker Swarm to drain connections before killing the pod.
  app.enableShutdownHooks();

  const port = process.env.PORT || 3000;
  await app.listen(port);
  
  logger.log(`Application is running on port: ${port}`);
  logger.log(`Health check available at: http://localhost:${port}/api/health`);
  logger.log(`Scalability Mode: Ready for Horizontal Scaling`);
}
bootstrap();
