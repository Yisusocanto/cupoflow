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
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  updateAppointmentSchema,
  updateAppointmentStatusSchema,
  type CreateAppointmentInput,
  type ListAppointmentsQueryInput,
  type UpdateAppointmentInput,
  type UpdateAppointmentStatusInput,
} from '@cupoflow/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user';
import { AppointmentsService } from '../application/appointments.service';

@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Post()
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createAppointmentSchema)) body: CreateAppointmentInput,
  ) {
    return this.appointmentsService.create(user.tenantId, body);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listAppointmentsQuerySchema)) query: ListAppointmentsQueryInput,
  ) {
    if (user.role === 'SPECIALIST') {
      if (!user.specialistId) {
        return [];
      }
      return this.appointmentsService.list(user.tenantId, {
        ...query,
        specialistId: user.specialistId,
      });
    }
    return this.appointmentsService.list(user.tenantId, query);
  }

  @Patch(':id')
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateAppointmentSchema)) body: UpdateAppointmentInput,
  ) {
    return this.appointmentsService.update(user.tenantId, id, body);
  }

  @Patch(':id/status')
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST', 'SPECIALIST')
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateAppointmentStatusSchema)) body: UpdateAppointmentStatusInput,
  ) {
    const scopedSpecialistId = user.role === 'SPECIALIST' ? user.specialistId : undefined;
    return this.appointmentsService.updateStatus(user.tenantId, id, body, scopedSpecialistId);
  }
}
