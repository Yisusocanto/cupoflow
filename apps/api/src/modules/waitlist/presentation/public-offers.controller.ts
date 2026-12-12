import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import type { PublicOfferView } from '@cupoflow/shared';
import { WaitlistEngineService } from '../application/waitlist-engine.service';

@Controller('public/offers')
export class PublicOffersController {
  constructor(private readonly waitlistEngine: WaitlistEngineService) {}

  @Get(':token')
  getOffer(@Param('token', ParseUUIDPipe) token: string): Promise<PublicOfferView> {
    return this.waitlistEngine.getOfferByToken(token);
  }

  @Post(':token/claim')
  @HttpCode(HttpStatus.OK)
  claimOffer(@Param('token', ParseUUIDPipe) token: string): Promise<PublicOfferView> {
    return this.waitlistEngine.claimOfferByToken(token);
  }

  @Post(':token/decline')
  @HttpCode(HttpStatus.OK)
  declineOffer(@Param('token', ParseUUIDPipe) token: string): Promise<PublicOfferView> {
    return this.waitlistEngine.declineOfferByToken(token);
  }
}
