import {
  Body,
  Controller,
  Delete,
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
  createScheduleTemplateSchema,
  updateScheduleTemplateSchema,
  type CreateScheduleTemplateInput,
  type ScheduleTemplateItem,
  type UpdateScheduleTemplateInput,
} from '@cupoflow/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CatalogService } from './catalog.service';

@Controller('schedule-templates')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ScheduleTemplatesController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  @Roles('OWNER', 'ADMIN', 'RECEPTIONIST')
  list(@CurrentUser() user: AuthenticatedUser): Promise<ScheduleTemplateItem[]> {
    return this.catalogService.listScheduleTemplates(user.tenantId);
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createScheduleTemplateSchema)) body: CreateScheduleTemplateInput,
  ): Promise<ScheduleTemplateItem> {
    return this.catalogService.createScheduleTemplate(user.tenantId, body);
  }

  @Patch(':id')
  @Roles('OWNER', 'ADMIN')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateScheduleTemplateSchema)) body: UpdateScheduleTemplateInput,
  ): Promise<ScheduleTemplateItem> {
    return this.catalogService.updateScheduleTemplate(user.tenantId, id, body);
  }

  @Delete(':id')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.catalogService.deleteScheduleTemplate(user.tenantId, id);
  }
}
