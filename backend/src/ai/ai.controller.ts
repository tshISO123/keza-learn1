
import { Body, Controller, Post, UseGuards, Req } from '@nestjs/common';
import { AiService } from './ai.service';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { Throttle } from '@nestjs/throttler';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

@Controller('ai')
@UseGuards(AtGuard)
export class AiController {
  constructor(private aiService: AiService) {}

  @Post('assessment/generate')
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // Limit generation rate
  async generateAssessment(
    @GetCurrentUser('sub') userId: string,
    @GetCurrentUser() user: any,
    @Body() dto: { topic: string; grade: string; difficulty?: string }
  ) {
    // Note: We access the Organization ID embedded in the JWT payload (if implemented in strategy)
    // Or we fetch it. For now, assume it's attached to user object in request.
    // In a real app, 'user' payload comes from AtStrategy.
    
    // We use the new Cost-Saving Cache method
    return this.aiService.generateCachedQuiz(
      resolveOrganizationId(user, 'free-tier') || 'free-tier', 
        userId, 
        dto.topic, 
        dto.grade, 
        dto.difficulty || 'Medium'
    );
  }
}
