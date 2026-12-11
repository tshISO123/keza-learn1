
import { Module } from '@nestjs/common';
import { MemoryService } from './memory.service';
import { VectorStoreService } from './vector-store.service';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [AiModule],
  providers: [MemoryService, VectorStoreService],
  exports: [MemoryService, VectorStoreService],
})
export class MemoryModule {}
