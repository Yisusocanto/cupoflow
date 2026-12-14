import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { createTimeOffBlockSchema, type CreateTimeOffBlockInput } from '@cupoflow/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import { CatalogService } from './catalog.service';

@Controller('time-off-blocks')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TimeOffController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('specialistId', new ParseUUIDPipe({ optional: true })) specialistId?: string,
  ) {
    if (user.role === 'SPECIALIST') {
      if (!user.specialistId) {
        return [];
      }
      return this.catalogService.listTimeOffBlocks(user.tenantId, user.specialistId, true);
    }
    return this.catalogService.listTimeOffBlocks(user.tenantId, specialistId);
  }

  @Post()
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createTimeOffBlockSchema)) body: CreateTimeOffBlockInput,
  ) {
    return this.catalogService.createTimeOffBlock(user.tenantId, body);
  }

  @Delete(':id')
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.catalogService.deleteTimeOffBlock(user.tenantId, id);
  }
}
