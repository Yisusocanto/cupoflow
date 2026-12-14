import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  type TenantSettingsResponse,
  type UpdateTenantSettingsInput,
  updateTenantSettingsSchema,
} from '@cupoflow/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { TenantSettingsService } from './tenant-settings.service';

@Controller('tenant/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TenantSettingsController {
  constructor(private readonly tenantSettingsService: TenantSettingsService) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  getSettings(@CurrentUser() user: AuthenticatedUser): Promise<TenantSettingsResponse> {
    return this.tenantSettingsService.getSettings(user.tenantId);
  }

  @Patch()
  @Roles('OWNER', 'ADMIN')
  updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateTenantSettingsSchema)) body: UpdateTenantSettingsInput,
  ): Promise<TenantSettingsResponse> {
    return this.tenantSettingsService.updateSettings(user.tenantId, body);
  }
}
