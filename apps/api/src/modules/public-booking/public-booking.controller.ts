import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  availabilityQuerySchema,
  createPublicBookingSchema,
  createWaitlistEntrySchema,
  type AvailabilityQueryInput,
  type AvailabilityResponse,
  type CreatePublicBookingInput,
  type CreateWaitlistEntryInput,
  type PublicAppointmentView,
  type PublicTenantProfile,
  type WaitlistEntryResponse,
} from '@cupoflow/shared';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PublicBookingService } from './public-booking.service';

@Controller('public')
export class PublicBookingController {
  constructor(private readonly publicBookingService: PublicBookingService) {}

  @Get('tenants/:slug')
  getTenantProfile(@Param('slug') slug: string): Promise<PublicTenantProfile> {
    return this.publicBookingService.getTenantProfile(slug);
  }

  @Get('tenants/:slug/availability')
  getAvailability(
    @Param('slug') slug: string,
    @Query(new ZodValidationPipe(availabilityQuerySchema)) query: AvailabilityQueryInput,
  ): Promise<AvailabilityResponse> {
    return this.publicBookingService.getAvailability(slug, query);
  }

  @Post('tenants/:slug/bookings')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  createBooking(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(createPublicBookingSchema)) body: CreatePublicBookingInput,
  ): Promise<PublicAppointmentView> {
    return this.publicBookingService.createBooking(slug, body);
  }

  @Post('tenants/:slug/waitlist')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.CREATED)
  joinWaitlist(
    @Param('slug') slug: string,
    @Body(new ZodValidationPipe(createWaitlistEntrySchema)) body: CreateWaitlistEntryInput,
  ): Promise<WaitlistEntryResponse> {
    return this.publicBookingService.joinWaitlist(slug, body);
  }

  @Get('appointments/:token')
  getAppointmentByToken(
    @Param('token', ParseUUIDPipe) token: string,
  ): Promise<PublicAppointmentView> {
    return this.publicBookingService.getAppointmentByToken(token);
  }

  @Post('appointments/:token/confirm')
  @HttpCode(HttpStatus.OK)
  confirmByToken(
    @Param('token', ParseUUIDPipe) token: string,
  ): Promise<PublicAppointmentView> {
    return this.publicBookingService.confirmByToken(token);
  }

  @Post('appointments/:token/cancel')
  @HttpCode(HttpStatus.OK)
  cancelByToken(
    @Param('token', ParseUUIDPipe) token: string,
  ): Promise<PublicAppointmentView> {
    return this.publicBookingService.cancelByToken(token);
  }
}
