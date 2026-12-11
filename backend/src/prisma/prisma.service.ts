
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

function createPrismaAdapter() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is required to initialize Prisma.');
  }

  return new PrismaPg({ connectionString });
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      adapter: createPrismaAdapter(),
    });
  }

  async onModuleInit() {
    await this.connectWithRetry();
  }

  async onModuleDestroy() {
    try {
      await this.$disconnect();
      this.logger.log('Disconnected from database gracefully.');
    } catch (err: any) {
      this.logger.error('Error during database disconnection:', err.message);
    }
  }

  /**
   * Safe recursive connection with exponential backoff
   * Retries the initial connection, e.g. while the database container is still starting.
   */
  private async connectWithRetry(retries = 5, delay = 2000) {
    try {
      await this.$connect();
      // With a driver adapter $connect() is lazy, so run a real round trip.
      await this.$queryRaw`SELECT 1`;
      this.logger.log('Connected to PostgreSQL.');
    } catch (err: any) {
      if (retries > 0) {
        this.logger.warn(`Database connection failed. Retrying in ${delay}ms... (${retries} attempts left).`);
        await new Promise(res => setTimeout(res, delay));
        return this.connectWithRetry(retries - 1, delay * 1.5);
      } else {
        this.logger.error('CRITICAL: Database connection failed after maximum retries. Application may be unstable.');
        throw err;
      }
    }
  }
}
