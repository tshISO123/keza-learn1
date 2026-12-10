
import { Controller, Get, UseGuards, BadRequestException } from '@nestjs/common';
import { BillingService } from './billing.service';
import { AtGuard } from '../common/guards/at.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';
import { GetCurrentUser } from '../common/decorators/get-current-user.decorator';
import { resolveOrganizationId } from '../common/tenant/tenant.util';

@Controller('billing')
@UseGuards(AtGuard, RolesGuard)
export class BillingController {
  constructor(private billingService: BillingService) {}

  @Get('stats')
  @Roles(Role.HEADMASTER, Role.ADMIN)
  async getStats(@GetCurrentUser() user: any) {
    const orgId = resolveOrganizationId(user, null);
    if (!orgId) {
      throw new BadRequestException('Organization context is required for billing stats.');
    }
    return this.billingService.getUsageStats(orgId);
  }
}
