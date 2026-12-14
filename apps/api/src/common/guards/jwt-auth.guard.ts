import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { userRoleSchema } from '@cupoflow/shared';
import { z } from 'zod';
import type { EnvConfig } from '../../config/env.schema';
import type { RequestWithUser } from '../types/authenticated-user';

const jwtPayloadSchema = z.object({
  sub: z.string().uuid(),
  tenantId: z.string().uuid(),
  email: z.string().email(),
  role: userRoleSchema,
  specialistId: z.string().uuid().nullable().optional(),
});

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractBearerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const rawPayload: unknown = await this.jwtService.verifyAsync(token, {
        secret: this.configService.get('JWT_ACCESS_SECRET', { infer: true }),
      });
      const parsed = jwtPayloadSchema.safeParse(rawPayload);
      if (!parsed.success) {
        throw new UnauthorizedException('Invalid access token payload');
      }

      request.user = {
        userId: parsed.data.sub,
        tenantId: parsed.data.tenantId,
        email: parsed.data.email,
        role: parsed.data.role,
        specialistId: parsed.data.specialistId ?? null,
      };
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  private extractBearerToken(authorizationHeader: string | undefined): string | null {
    if (!authorizationHeader) {
      return null;
    }
    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }
    return token;
  }
}
