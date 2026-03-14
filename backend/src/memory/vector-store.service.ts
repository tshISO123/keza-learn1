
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
                
                // Using raw query because Prisma schema likely uses Unsupported("vector")
                // Cast prisma to any to bypass strict type checking on raw execution in this context
                await (this.prisma as any).$executeRawUnsafe(
                    `INSERT INTO "Memory" ("id", "userId", "content", "vector", "metadata") 
                     VALUES ($1, $2, $3, $4::vector, $5)
                     ON CONFLICT ("id") DO UPDATE SET "content" = $3, "vector" = $4::vector, "metadata" = $5`,
                    record.id,
                    record.userId,
                    record.content,
                    vectorString,
                    record.metadata
                );
            } catch (error: any) {
                this.logger.error(`Failed to persist vector record ${record.id}:`, error.message);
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
        const results: any[] = await (this.prisma as any).$queryRawUnsafe(
            `SELECT "id", "userId", "content", "metadata", 1 - ("vector" <=> $1::vector) as score 
             FROM "Memory" 
             WHERE "userId" = $2 
             ORDER BY "vector" <=> $1::vector ASC 
             LIMIT $3`,
            vectorString,
            userId,
            limit
        );

        return results.map(r => ({
            id: r.id,
            userId: r.userId,
            content: r.content,
            vector: [], // Optimization: Don't return the heavy vector on read
            metadata: r.metadata,
            score: r.score
        }));

    } catch (error: any) {
        this.logger.error(`Vector search failed for user ${userId}:`, error.message);
        return [];
    }
  }
}
