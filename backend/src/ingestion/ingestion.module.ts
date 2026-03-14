
import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './ingestion.service';
import { AiModule } from '../ai/ai.module';
import { MemoryModule } from '../memory/memory.module';

@Module({
  imports: [AiModule, MemoryModule],
  controllers: [IngestionController],
  providers: [IngestionService],
})
export class IngestionModule {}
