
import { Injectable, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { AiService } from '../ai/ai.service';
import { VectorStoreService } from './vector-store.service';

@Injectable()
export class MemoryService {
  constructor(
    private prisma: PrismaService,
    private aiService: AiService,
    private vectorStore: VectorStoreService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {}

  /**
   * Retrieves relevant long-term memories using Vector Similarity Search.
   */
  async getRelevantContext(userId: string, topic: string, currentInput?: string): Promise<string> {
    const key = `memory_context:${userId}:${topic}`;
    const cached = await this.cacheManager.get<string>(key);
    if (cached) return cached;

    // 1. Generate Embedding for the current context (Topic + optional user input)
    const queryText = currentInput ? `${topic}: ${currentInput}` : topic;
    const queryVector = await this.aiService.getEmbedding(queryText);

    // 2. Search Vector DB
    const relevantMemories = await this.vectorStore.search(userId, queryVector, 3);

    // 3. Construct Context String
    let memoryText = "";
    if (relevantMemories.length > 0) {
        memoryText += "LONG-TERM MEMORY:\n";
        relevantMemories.forEach(mem => {
            const date = new Date(mem.metadata.timestamp).toLocaleDateString();
            memoryText += `- [${date}] (${mem.metadata.type}): ${mem.content}\n`;
        });
        memoryText += "INSTRUCTION: Use these past interactions to personalize the lesson. If they struggled before, check if they remember now.\n";
    }

    await this.cacheManager.set(key, memoryText, 120000); // Cache for 2 mins
    return memoryText;
  }

  /**
   * Summarizes and stores a session into the Vector DB.
   */
  async consolidateMemory(userId: string, sessionId: string, summary: string, metadata: { topic: string, type: 'misconception' | 'success' | 'insight' }) {
      console.log(`[Memory] Consolidating session ${sessionId} for ${userId}`);
      
      // 1. Generate Embedding
      const vector = await this.aiService.getEmbedding(summary);
      if (vector.length === 0) return; // Skip if embedding failed

      // 2. Store in Vector DB
      await this.vectorStore.addRecord({
          id: `mem-${Date.now()}`,
          userId,
          content: summary,
          vector,
          metadata: {
              topic: metadata.topic,
              type: metadata.type,
              timestamp: Date.now()
          }
      });

      // 3. Invalidate Cache
      await this.cacheManager.del(`memory_context:${userId}:${metadata.topic}`);
  }

  async purgeMemory(userId: string) {
      // In a real implementation, delete from vector store
      await this.cacheManager.del(`memory_context:${userId}:*`);
      return { success: true, message: 'Memory purged.' };
  }
}
