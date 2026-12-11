import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { LogActivityDto } from './dto/progress.dto';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { AtGuard } from '../common/guards/at.guard';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

@Controller('progress')
@UseGuards(AtGuard)
export class ProgressController {
  constructor(private progressService: ProgressService) {}

  @Get()
  async getMyProgress(@GetCurrentUser() user: any) {
    return this.progressService.getStudentProgress(user.sub, resolveOrganizationId(user));
  }

  @Post('log')
  async logActivity(
    @GetCurrentUser() user: any,
    @Body() dto: LogActivityDto,
  ) {
    return this.progressService.logActivity(user.sub, dto, resolveOrganizationId(user));
  }
}