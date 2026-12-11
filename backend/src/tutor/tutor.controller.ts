
import { Body, Controller, Post, UseGuards, Get, Param } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TutorService } from './tutor.service';
import { StartSessionDto, SendMessageDto } from './dto/tutor.dto';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

@Controller('tutor')
@UseGuards(AtGuard)
export class TutorController {
  constructor(private tutorService: TutorService) {}

  @Post('start')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // Limit session starts
  startSession(
    @GetCurrentUser() user: any,
    @Body() dto: StartSessionDto
  ) {
    return this.tutorService.startSession(user.sub, dto, resolveOrganizationId(user));
  }

  @Post('message')
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // STRICT: 5 AI messages per minute per user
  sendMessage(
    @GetCurrentUser() user: any,
    @Body() dto: SendMessageDto
  ) {
    return this.tutorService.processUserMessage(user.sub, dto.sessionId, dto.content, false, resolveOrganizationId(user));
  }

  @Post('session/:id/archive')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  archiveSession(
    @GetCurrentUser() user: any,
    @Param('id') sessionId: string,
    @Body() body: { messages: any[] }
  ) {
      return this.tutorService.archiveSession(user.sub, sessionId, body.messages, resolveOrganizationId(user));
  }

  // NEW: Post-session assessment endpoint
  @Post('session/:id/end')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  endSession(
    @GetCurrentUser() user: any,
    @Param('id') sessionId: string,
    @Body() body: { objectiveId?: string }
  ) {
      return this.tutorService.endSession(user.sub, sessionId, body.objectiveId, resolveOrganizationId(user));
  }
}
