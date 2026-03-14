
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { IngestionService } from './ingestion.service';
import { AtGuard } from '../common/guards/at.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';

@Controller('ingestion')
@UseGuards(AtGuard, RolesGuard)
export class IngestionController {
  constructor(private ingestionService: IngestionService) {}

  @Post('text')
  @Roles(Role.ADMIN, Role.TEACHER, Role.HEADMASTER)
  async ingestText(
    @GetCurrentUser('sub') userId: string,
    @Body() body: { content: string; metadata?: any }
  ) {
    return this.ingestionService.processDocument(userId, body.content, body.metadata || {});
  }
}
