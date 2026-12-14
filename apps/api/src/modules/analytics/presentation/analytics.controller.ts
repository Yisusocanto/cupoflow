import {
  type AnalyticsOverviewQuery,
  analyticsOverviewQuerySchema,
  type AnalyticsOverviewResponse,
} from '@cupoflow/shared';
import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user';
import { AnalyticsService } from '../application/analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('overview')
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST', 'SPECIALIST')
  getOverview(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(analyticsOverviewQuerySchema)) query: AnalyticsOverviewQuery,
  ): Promise<AnalyticsOverviewResponse> {
    const scopedSpecialistId = user.role === 'SPECIALIST' ? user.specialistId : undefined;
    return this.analyticsService.getOverview(user.tenantId, query.days, scopedSpecialistId);
  }
}
