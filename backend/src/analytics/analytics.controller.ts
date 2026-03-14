
import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { DailyAssessmentDto, SessionStartDto, SessionEndDto, TutorFeedbackDto } from './dto/analytics.dto';
import { AtGuard } from '../common/guards/at.guard';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';
import { Throttle } from '@nestjs/throttler';

@Controller('analytics')
@UseGuards(AtGuard)
export class AnalyticsController {
  constructor(private analyticsService: AnalyticsService) {}

  // --- Student Routes ---

  @Get('student/growth')
  getMyGrowth(@GetCurrentUser('sub') userId: string) {
    return this.analyticsService.getStudentImprovementHistory(userId);
  }

  @Get('student/time')
  getMyTimeDistribution(@GetCurrentUser('sub') userId: string) {
    return this.analyticsService.getLearningTimeDistribution(userId);
  }

  @Post('session/start')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  startSession(@GetCurrentUser('sub') userId: string, @Body() dto: SessionStartDto) {
    return this.analyticsService.startSession(userId, dto);
  }

  @Post('session/end')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  endSession(@Body() dto: SessionEndDto) {
    return this.analyticsService.endSession(dto.sessionId);
  }

  @Post('tutor/feedback')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  logFeedback(@GetCurrentUser('sub') userId: string, @Body() dto: TutorFeedbackDto) {
    return this.analyticsService.logTutorFeedback(userId, dto);
  }

  // --- Admin/Teacher Routes ---

  @Get('class/:grade/overview')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getClassOverview(@Param('grade') grade: string) {
    return this.analyticsService.getClassInsights(grade);
  }

  @Post('daily/run')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  queueDailyAssessment(@Body() dto: DailyAssessmentDto) {
    return this.analyticsService.queueDailyAssessment(dto);
  }

  @Get('daily/summary/grade/:grade')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getGradeSummary(@Param('grade') grade: string, @Query('date') date?: string) {
    return this.analyticsService.getDailyGradeSummary(grade, date);
  }

  @Get('daily/summary/student/:studentId')
  @UseGuards(RolesGuard)
  @Roles(Role.TEACHER, Role.ADMIN)
  getStudentSummary(@Param('studentId') studentId: string, @Query('date') date?: string) {
    return this.analyticsService.getDailyStudentSummary(studentId, date);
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
  getTutorQuality() {
    return this.analyticsService.getTutorQualityStats();
  }
}
