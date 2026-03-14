import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { LogActivityDto } from './dto/progress.dto';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { AtGuard } from '../common/guards/at.guard';

@Controller('progress')
@UseGuards(AtGuard)
export class ProgressController {
  constructor(private progressService: ProgressService) {}

  @Get()
  async getMyProgress(@GetCurrentUser('sub') userId: string) {
    return this.progressService.getStudentProgress(userId);
  }

  @Post('log')
  async logActivity(
    @GetCurrentUser('sub') userId: string,
    @Body() dto: LogActivityDto,
  ) {
    return this.progressService.logActivity(userId, dto);
  }
}