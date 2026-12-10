
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma';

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
      // SCALABILITY: Log queries that take too long in dev to identify bottlenecks
      log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
      adapter: createPrismaAdapter(),
    });
  }

  async onModuleInit() {
    await this.connectWithRetry();
    await this.initializeExtensions();
  }

  async onModuleDestroy() {
    try {
      // FIX: Cast to any to resolve TS error regarding $disconnect visibility
      await (this as any).$disconnect();
      this.logger.log('Disconnected from database gracefully.');
    } catch (err: any) {
      this.logger.error('Error during database disconnection:', err.message);
    }
  }

  /**
   * Safe recursive connection with exponential backoff
   * Critical for 100k+ users where DB might be momentarily busy during scaling events.
   */
  private async connectWithRetry(retries = 5, delay = 2000) {
    try {
      // FIX: Cast to any to resolve TS error regarding $connect visibility
      await (this as any).$connect();
      this.logger.log('Successfully established link with PostgreSQL instance.');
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

  /**
   * Ensures the pgvector extension is active for student memory RAG.
   */
  private async initializeExtensions() {
    try {
      // Direct SQL to ensure the vector extension exists for our Unsupported("vector") fields
      // FIX: Cast to any to resolve TS error regarding $executeRawUnsafe visibility
      await (this as any).$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS vector;');
      this.logger.log('Semantic Engine: pgvector extension verified.');
    } catch (err: any) {
      this.logger.error('Failed to initialize database extensions:', err.message);
    }
  }
}
