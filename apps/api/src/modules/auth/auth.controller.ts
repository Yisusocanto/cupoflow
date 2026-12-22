import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import {
  forgotPasswordSchema,
  loginSchema,
  registerTenantSchema,
  resetPasswordSchema,
  type AuthMessageResponse,
  type AuthResponse,
  type ForgotPasswordInput,
  type LoginInput,
  type RegisterTenantInput,
  type ResetPasswordInput,
} from '@cupoflow/shared';
import type { Request, Response } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { AuthenticatedUser } from '../../common/types/authenticated-user';
import type { EnvConfig } from '../../config/env.schema';
import { AuthService, type AuthProfileResult } from './auth.service';

export const REFRESH_COOKIE_NAME = 'cupoflow_refresh_token';
const REFRESH_COOKIE_PATH = '/api/v1/auth';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  @Post('register-tenant')
  @Throttle({ default: { limit: 5, ttl: 300_000 } })
  @HttpCode(HttpStatus.CREATED)
  async registerTenant(
    @Body(new ZodValidationPipe(registerTenantSchema)) body: RegisterTenantInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const issued = await this.authService.registerTenant(body);
    this.setRefreshCookie(response, issued.refreshToken, issued.refreshExpiresAt);
    return issued.response;
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const issued = await this.authService.login(body);
    this.setRefreshCookie(response, issued.refreshToken, issued.refreshExpiresAt);
    return issued.response;
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 300_000 } })
  @HttpCode(HttpStatus.OK)
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ): Promise<AuthMessageResponse> {
    return this.authService.forgotPassword(body);
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 300_000 } })
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
  ): Promise<AuthMessageResponse> {
    return this.authService.resetPassword(body);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const rawToken = this.readRefreshCookie(request);
    const issued = await this.authService.refresh(rawToken);
    this.setRefreshCookie(response, issued.refreshToken, issued.refreshExpiresAt);
    return issued.response;
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    const rawToken = this.readRefreshCookie(request);
    await this.authService.logout(rawToken);
    this.clearRefreshCookie(response);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async getMe(@CurrentUser() user: AuthenticatedUser): Promise<AuthProfileResult> {
    return this.authService.getMe(user.userId, user.tenantId);
  }

  private readRefreshCookie(request: Request): string | undefined {
    const cookies = request.cookies as Record<string, unknown> | undefined;
    const raw = cookies?.[REFRESH_COOKIE_NAME];
    return typeof raw === 'string' && raw.length > 0 ? raw : undefined;
  }

  private setRefreshCookie(response: Response, token: string, expiresAt: Date): void {
    const isProduction = this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const domain = this.configService.get('COOKIE_DOMAIN', { infer: true });
    response.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_COOKIE_PATH,
      expires: expiresAt,
      ...(domain ? { domain } : {}),
    });
  }

  private clearRefreshCookie(response: Response): void {
    const isProduction = this.configService.get('NODE_ENV', { infer: true }) === 'production';
    const domain = this.configService.get('COOKIE_DOMAIN', { infer: true });
    response.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_COOKIE_PATH,
      ...(domain ? { domain } : {}),
    });
  }
}
