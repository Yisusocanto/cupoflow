import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  createStaffWaitlistEntrySchema,
  type CreateStaffWaitlistEntryInput,
  type DashboardWaitlistSummary,
} from '@cupoflow/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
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

  @Post()
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  @HttpCode(HttpStatus.CREATED)
  createEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createStaffWaitlistEntrySchema)) body: CreateStaffWaitlistEntryInput,
  ) {
    return this.waitlistEngine.createStaffEntry(user.tenantId, body);
  }

  @Patch(':id/cancel')
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  cancelEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.waitlistEngine.cancelEntry(user.tenantId, id);
  }
}
