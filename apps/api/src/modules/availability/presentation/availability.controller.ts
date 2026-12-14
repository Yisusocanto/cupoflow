import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  availabilityQuerySchema,
  type AvailabilityQueryInput,
  type AvailabilityResponse,
} from '@cupoflow/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user';
import { AvailabilityService } from '../application/availability.service';

@Controller('availability')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  getAvailability(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(availabilityQuerySchema)) query: AvailabilityQueryInput,
  ): Promise<AvailabilityResponse> {
    return this.availabilityService.getAvailability(user.tenantId, query, {
      minStartUtcMs: Date.now(),
    });
  }
}
