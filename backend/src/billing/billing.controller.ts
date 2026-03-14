
import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import { BillingService } from './billing.service';
import { AtGuard } from '../common/guards/at.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';

@Controller('billing')
@UseGuards(AtGuard, RolesGuard)
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get('stats')
  @Roles(Role.HEADMASTER, Role.ADMIN)
  async getStats(@GetCurrentUser() user: any) {
    // In a real app, we get orgId from the user's token or DB profile
    // For MVP, we use a default or the user's ID as a proxy for the org if not set
    const orgId = user.orgId || 'default-school-org';
    return this.billingService.getUsageStats(orgId);
  }
}
