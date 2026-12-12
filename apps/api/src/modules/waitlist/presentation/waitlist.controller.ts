import { Controller, Get, UseGuards } from '@nestjs/common';
import type { DashboardWaitlistSummary } from '@cupoflow/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

@Controller('waitlist')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WaitlistController {
  constructor(private readonly waitlistEngine: WaitlistEngineService) {}

  @Get('summary')
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST', 'SPECIALIST')
  getSummary(@CurrentUser() user: AuthenticatedUser): Promise<DashboardWaitlistSummary> {
    return this.waitlistEngine.getDashboardSummary(user.tenantId);
  }
}
