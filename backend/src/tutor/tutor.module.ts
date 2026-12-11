import { AiModule } from '../ai/ai.module';
import { MemoryModule } from '../memory/memory.module';
import { Module } from '@nestjs/common';
import { TutorService } from './tutor.service';
import { TutorController } from './tutor.controller';
import { TutorGateway } from './tutor.gateway';
import { ProgressModule } from '../progress/progress.module';
import { PromptBuilderService } from './prompt-builder.service';

@Module({
  imports: [ProgressModule, AiModule, MemoryModule],
  controllers: [TutorController],
  providers: [TutorService, TutorGateway, PromptBuilderService],
})
export class TutorModule {}