
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface VectorRecord {
  id: string;
  userId: string;
  content: string;
  vector: number[];
  metadata: {
    topic?: string;
    type: 'misconception' | 'success' | 'insight';
    timestamp: number;
  };
}

@Injectable()
export class VectorStoreService {
  private readonly logger = new Logger(VectorStoreService.name);
  
  // Concurrency Guard: Serialized Write Queue
  private writeQueue: VectorRecord[] = [];
  private isProcessingQueue = false;

  constructor(private prisma: PrismaService) {}

  /**
   * THREAD-SAFE: Add Record to Postgres
   * Buffers writes to an internal queue and flushes them sequentially 
   * to ensure database connection stability under load.
   */
  async addRecord(record: VectorRecord) {
    this.writeQueue.push(record);
    this.processWriteQueue();
  }

  private async processWriteQueue() {
    if (this.isProcessingQueue || this.writeQueue.length === 0) return;
    
    this.isProcessingQueue = true;
    
    while (this.writeQueue.length > 0) {
        const record = this.writeQueue.shift();
        if (record) {
            try {
                // Prepare vector string for Postgres format: '[0.1,0.2,...]'
                const vectorString = `[${record.vector.join(',')}]`;
                
                // Raw SQL because Prisma cannot write Unsupported("vector") columns.
                // Tagged template: every value is sent as a bound parameter.
                const metadata = JSON.stringify(record.metadata);
                await this.prisma.$executeRaw`
                    INSERT INTO "Memory" ("id", "userId", "content", "vector", "metadata")
                    VALUES (${record.id}, ${record.userId}, ${record.content}, ${vectorString}::vector, ${metadata}::jsonb)
                    ON CONFLICT ("id") DO UPDATE
                    SET "content" = EXCLUDED."content", "vector" = EXCLUDED."vector", "metadata" = EXCLUDED."metadata"`;
            } catch (error: any) {
                this.logger.error(`Failed to persist vector record ${record.id}: ${error.message}`);
            }
        }
        // Yield to event loop
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    
    this.isProcessingQueue = false;
  }

  /**
   * SEMANTIC SEARCH: Uses pgvector cosine similarity operator (<=>)
   */
  async search(userId: string, queryVector: number[], limit: number = 3): Promise<VectorRecord[]> {
    if (queryVector.length === 0) return [];

    try {
        const vectorString = `[${queryVector.join(',')}]`;

        // Execute raw SQL for cosine similarity
        // We select 1 - (vector <=> query) to get similarity score (0 to 1)
        const safeLimit = Math.max(1, Math.min(50, Math.floor(limit)));
        const results = await this.prisma.$queryRaw<any[]>`
            SELECT "id", "userId", "content", "metadata", 1 - ("vector" <=> ${vectorString}::vector) AS score
            FROM "Memory"
            WHERE "userId" = ${userId}
            ORDER BY "vector" <=> ${vectorString}::vector ASC
            LIMIT ${safeLimit}`;

        return results.map(r => ({
            id: r.id,
            userId: r.userId,
            content: r.content,
            vector: [], // Optimization: Don't return the heavy vector on read
            metadata: r.metadata,
            score: r.score
        }));

    } catch (error: any) {
        this.logger.error(`Vector search failed: ${error.message}`);
        return [];
    }
  }
}
