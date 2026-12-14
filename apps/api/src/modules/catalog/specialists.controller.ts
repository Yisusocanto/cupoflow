import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  applyScheduleTemplateSchema,
  assignSpecialistServiceSchema,
  createSpecialistSchema,
  replaceWorkingHoursSchema,
  updateSpecialistSchema,
  upsertSpecialistAccountSchema,
  type ApplyScheduleTemplateInput,
  type AssignSpecialistServiceInput,
  type CreateSpecialistInput,
  type ReplaceWorkingHoursInput,
  type UpdateSpecialistInput,
  type UpsertSpecialistAccountInput,
} from '@cupoflow/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CatalogService } from './catalog.service';

@Controller('specialists')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SpecialistsController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    const scopedSpecialistId = user.role === 'SPECIALIST' ? user.specialistId : undefined;
    return this.catalogService.listSpecialists(user.tenantId, scopedSpecialistId);
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createSpecialistSchema)) body: CreateSpecialistInput,
  ) {
    return this.catalogService.createSpecialist(user.tenantId, body);
  }

  @Patch(':id')
  @Roles('OWNER', 'ADMIN')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateSpecialistSchema)) body: UpdateSpecialistInput,
  ) {
    return this.catalogService.updateSpecialist(user.tenantId, id, body);
  }

  @Put(':id/services')
  @Roles('OWNER', 'ADMIN')
  assignService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(assignSpecialistServiceSchema)) body: AssignSpecialistServiceInput,
  ) {
    return this.catalogService.assignServiceToSpecialist(user.tenantId, id, body);
  }

  @Delete(':id/services/:serviceId')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unassignService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('serviceId', ParseUUIDPipe) serviceId: string,
  ): Promise<void> {
    await this.catalogService.unassignServiceFromSpecialist(user.tenantId, id, serviceId);
  }

  @Get(':id/working-hours')
  getWorkingHours(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    if (user.role === 'SPECIALIST' && user.specialistId !== id) {
      throw new ForbiddenException('Solo puedes consultar tu propio horario');
    }
    return this.catalogService.getWorkingHours(user.tenantId, id);
  }

  @Put(':id/account')
  @Roles('OWNER', 'ADMIN')
  upsertAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(upsertSpecialistAccountSchema)) body: UpsertSpecialistAccountInput,
  ) {
    return this.catalogService.upsertSpecialistAccount(user.tenantId, id, body);
  }

  @Put(':id/working-hours')
  @Roles('OWNER', 'ADMIN')
  replaceWorkingHours(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(replaceWorkingHoursSchema)) body: ReplaceWorkingHoursInput,
  ) {
    return this.catalogService.replaceWorkingHours(user.tenantId, id, body);
  }

  @Post(':id/apply-schedule-template')
  @Roles('OWNER', 'ADMIN')
  applyScheduleTemplate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(applyScheduleTemplateSchema)) body: ApplyScheduleTemplateInput,
  ) {
    return this.catalogService.applyScheduleTemplateToSpecialist(
      user.tenantId,
      id,
      body.templateId,
    );
  }
}
