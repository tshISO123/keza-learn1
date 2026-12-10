
import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { DailyAssessmentDto, SessionStartDto, SessionEndDto, TutorFeedbackDto } from './dto/analytics.dto';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';
import { Throttle } from '@nestjs/throttler';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

@Controller('analytics')
@UseGuards(AtGuard)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  // --- Student Routes ---

  @Get('student/growth')
  getMyGrowth(@GetCurrentUser() user: any) {
    return this.analyticsService.getStudentImprovementHistory(user.sub, resolveOrganizationId(user));
  }

  @Get('student/time')
  getMyTimeDistribution(@GetCurrentUser() user: any) {
    return this.analyticsService.getLearningTimeDistribution(user.sub, resolveOrganizationId(user));
  }

  @Post('session/start')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  startSession(@GetCurrentUser() user: any, @Body() dto: SessionStartDto) {
    return this.analyticsService.startSession(user.sub, dto, resolveOrganizationId(user));
  }

  @Post('session/end')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  endSession(@GetCurrentUser() user: any, @Body() dto: SessionEndDto) {
    return this.analyticsService.endSession(dto.sessionId, resolveOrganizationId(user));
  }

  @Post('tutor/feedback')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  logFeedback(@GetCurrentUser() user: any, @Body() dto: TutorFeedbackDto) {
    return this.analyticsService.logTutorFeedback(user.sub, dto, resolveOrganizationId(user));
  }

  // --- Admin/Teacher Routes ---

  @Get('class/:grade/overview')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getClassOverview(@GetCurrentUser() user: any, @Param('grade') grade: string) {
    return this.analyticsService.getClassInsights(grade, resolveOrganizationId(user));
  }

  @Post('daily/run')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  queueDailyAssessment(@GetCurrentUser() user: any, @Body() dto: DailyAssessmentDto) {
    return this.analyticsService.queueDailyAssessment(dto, resolveOrganizationId(user));
  }

  @Get('daily/summary/grade/:grade')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getGradeSummary(@GetCurrentUser() user: any, @Param('grade') grade: string, @Query('date') date?: string) {
    return this.analyticsService.getDailyGradeSummary(grade, date, resolveOrganizationId(user));
  }

  @Get('daily/summary/student/:studentId')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getStudentSummary(@GetCurrentUser() user: any, @Param('studentId') studentId: string, @Query('date') date?: string) {
    return this.analyticsService.getDailyStudentSummary(studentId, date, resolveOrganizationId(user));
  }

  @Post('report/generate')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  generateSchoolReport(@Body() data: any) {
      return this.analyticsService.triggerSchoolReportGeneration(data);
  }

  @Get('tutor/quality')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  getTutorQuality(@GetCurrentUser() user: any) {
    return this.analyticsService.getTutorQualityStats(resolveOrganizationId(user));
  }
}
