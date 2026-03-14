import { Module } from '@nestjs/common';
import { TutorService } from './tutor.service';
import { TutorController } from './tutor.controller';
import { TutorGateway } from './tutor.gateway';
import { ProgressModule } from '../progress/progress.module';
import { PromptBuilderService } from './prompt-builder.service';

@Module({
  imports: [ProgressModule],
  controllers: [TutorController],
  providers: [TutorService, TutorGateway, PromptBuilderService],
})
export class TutorModule {}