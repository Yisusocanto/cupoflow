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
import {
  loginSchema,
  registerTenantSchema,
  type AuthResponse,
  type LoginInput,
  type RegisterTenantInput,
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
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponse> {
    const issued = await this.authService.login(body);
    this.setRefreshCookie(response, issued.refreshToken, issued.refreshExpiresAt);
    return issued.response;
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
    response.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_COOKIE_PATH,
      expires: expiresAt,
    });
  }

  private clearRefreshCookie(response: Response): void {
    const isProduction = this.configService.get('NODE_ENV', { infer: true }) === 'production';
    response.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isProduction,
      path: REFRESH_COOKIE_PATH,
    });
  }
}
