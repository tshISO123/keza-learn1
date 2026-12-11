import { Module } from '@nestjs/common';
import { ProgressController } from './progress.controller';
import { ProgressService } from './progress.service';
import { AdaptiveService } from './adaptive.service';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [AiModule],
  controllers: [ProgressController],
  providers: [ProgressService, AdaptiveService],
  exports: [ProgressService], // Exported for use in other modules if needed
})
export class ProgressModule {}