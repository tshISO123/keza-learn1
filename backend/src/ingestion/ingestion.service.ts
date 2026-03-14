
import { Injectable, Logger } from '@nestjs/common';
import { AiService } from '../ai/ai.service';
import { VectorStoreService } from '../memory/vector-store.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private aiService: AiService,
    private vectorStore: VectorStoreService
  ) {}

  async processDocument(userId: string, content: string, metadata: any) {
    this.logger.log(`Starting ingestion for user ${userId}. Content length: ${content.length}`);

    // 1. Chunking (Simple Sentence/Paragraph Splitter)
    // In production, use a proper recursive character text splitter
    const chunks = this.chunkText(content, 1000); 

    let processed = 0;

    // 2. Process Chunks
    for (const chunk of chunks) {
      try {
        const vector = await this.aiService.getEmbedding(chunk);
        
        if (vector.length > 0) {
            await this.vectorStore.addRecord({
                id: uuidv4(),
                userId,
                content: chunk,
                vector,
                metadata: {
                    ...metadata,
                    timestamp: Date.now(),
                    type: 'curriculum_resource'
                }
            });
            processed++;
        }
      } catch (e) {
        this.logger.error(`Failed to embed chunk: ${e}`);
      }
    }

    return { success: true, chunksProcessed: processed, totalChunks: chunks.length };
  }

  private chunkText(text: string, maxLength: number): string[] {
    const chunks = [];
    let currentChunk = "";
    
    const sentences = text.split(/(?<=[.?!])\s+/);

    for (const sentence of sentences) {
      if ((currentChunk + sentence).length > maxLength) {
        chunks.push(currentChunk);
        currentChunk = sentence;
      } else {
        currentChunk += (currentChunk ? " " : "") + sentence;
      }
    }
    if (currentChunk) chunks.push(currentChunk);
    
    return chunks;
  }
}
