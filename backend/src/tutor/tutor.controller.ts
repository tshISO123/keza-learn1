
import { Body, Controller, Post, UseGuards, Get, Param } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TutorService } from './tutor.service';
import { StartSessionDto, SendMessageDto } from './dto/tutor.dto';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';

@Controller('tutor')
@UseGuards(AtGuard)
export class TutorController {
  constructor(private tutorService: TutorService) {}

  @Post('start')
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // Limit session starts
  startSession(
    @GetCurrentUser('sub') userId: string,
    @Body() dto: StartSessionDto
  ) {
    return this.tutorService.startSession(userId, dto);
  }

  @Post('message')
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // STRICT: 5 AI messages per minute per user
  sendMessage(
    @GetCurrentUser('sub') userId: string,
    @Body() dto: SendMessageDto
  ) {
    return this.tutorService.processUserMessage(userId, dto.sessionId, dto.content);
  }

  @Post('session/:id/archive')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  archiveSession(
    @GetCurrentUser('sub') userId: string,
    @Param('id') sessionId: string,
    @Body() body: { messages: any[] }
  ) {
      return this.tutorService.archiveSession(userId, sessionId, body.messages);
  }

  // NEW: Post-session assessment endpoint
  @Post('session/:id/end')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  endSession(
    @GetCurrentUser('sub') userId: string,
    @Param('id') sessionId: string,
    @Body() body: { objectiveId?: string }
  ) {
      return this.tutorService.endSession(userId, sessionId, body.objectiveId);
  }
}
