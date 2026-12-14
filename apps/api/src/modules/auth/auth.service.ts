import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Tenant, User } from '@prisma/client';
import type { AuthResponse, AuthTenant, AuthUser, LoginInput, RegisterTenantInput } from '@cupoflow/shared';
import { randomBytes } from 'node:crypto';
import type { EnvConfig } from '../../config/env.schema';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { isUniqueViolationError } from './prisma-auth.helpers';
import { hashOpaqueToken, hashPassword, verifyPassword } from './password-hasher';

export interface AuthIssueResult {
  response: AuthResponse;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AuthProfileResult {
  user: AuthUser;
  tenant: AuthTenant;
}

type AuthUserWithSpecialist = User & { specialist?: { id: string } | null };

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  async registerTenant(input: RegisterTenantInput): Promise<AuthIssueResult> {
    const passwordHash = await hashPassword(input.password);
    const rawRefreshToken = this.generateRefreshToken();
    const refreshExpiresAt = this.computeRefreshExpiry();

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const tenant = await tx.tenant.create({
          data: {
            name: input.tenantName,
            slug: input.tenantSlug,
            timezone: input.timezone,
            industry: input.industry,
          },
        });

        const user = await tx.user.create({
          data: {
            tenantId: tenant.id,
            email: input.email,
            fullName: input.ownerFullName,
            passwordHash,
            role: 'OWNER',
          },
        });

        await tx.refreshToken.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            tokenHash: hashOpaqueToken(rawRefreshToken),
            expiresAt: refreshExpiresAt,
          },
        });

        return { tenant, user };
      });

      const accessToken = await this.signAccessToken(created.user);
      return {
        response: {
          accessToken,
          user: this.toAuthUser(created.user),
          tenant: this.toAuthTenant(created.tenant),
        },
        refreshToken: rawRefreshToken,
        refreshExpiresAt,
      };
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Tenant slug is already in use');
      }
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthIssueResult> {
    const account = await this.findAccountForLogin(input);

    const rawRefreshToken = this.generateRefreshToken();
    const refreshExpiresAt = this.computeRefreshExpiry();

    await this.prisma.refreshToken.create({
      data: {
        tenantId: account.tenant.id,
        userId: account.user.id,
        tokenHash: hashOpaqueToken(rawRefreshToken),
        expiresAt: refreshExpiresAt,
      },
    });

    const accessToken = await this.signAccessToken(account.user);
    return {
      response: {
        accessToken,
        user: this.toAuthUser(account.user),
        tenant: this.toAuthTenant(account.tenant),
      },
      refreshToken: rawRefreshToken,
      refreshExpiresAt,
    };
  }

  async refresh(rawRefreshToken: string | undefined): Promise<AuthIssueResult> {
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Missing refresh token');
    }

    const tokenHash = hashOpaqueToken(rawRefreshToken);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: { include: { specialist: { select: { id: true } } } },
        tenant: true,
      },
    });

    if (
      !existing ||
      existing.revokedAt !== null ||
      existing.expiresAt <= new Date() ||
      !existing.user.isActive ||
      !existing.tenant.isActive
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const nextRawToken = this.generateRefreshToken();
    const nextExpiresAt = this.computeRefreshExpiry();

    await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.refreshToken.updateMany({
        where: { id: existing.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (revoked.count !== 1) {
        throw new UnauthorizedException('Refresh token already used');
      }

      await tx.refreshToken.create({
        data: {
          tenantId: existing.tenantId,
          userId: existing.userId,
          tokenHash: hashOpaqueToken(nextRawToken),
          expiresAt: nextExpiresAt,
        },
      });
    });

    const accessToken = await this.signAccessToken(existing.user);
    return {
      response: {
        accessToken,
        user: this.toAuthUser(existing.user),
        tenant: this.toAuthTenant(existing.tenant),
      },
      refreshToken: nextRawToken,
      refreshExpiresAt: nextExpiresAt,
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) {
      return;
    }

    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: hashOpaqueToken(rawRefreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async getMe(userId: string, tenantId: string): Promise<AuthProfileResult> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        tenantId,
        isActive: true,
        tenant: { isActive: true },
      },
      include: {
        tenant: true,
        specialist: { select: { id: true } },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Authenticated account is unavailable');
    }

    return {
      user: this.toAuthUser(user),
      tenant: this.toAuthTenant(user.tenant),
    };
  }

  private async findAccountForLogin(
    input: LoginInput,
  ): Promise<{ user: AuthUserWithSpecialist; tenant: Tenant }> {
    if (input.tenantSlug) {
      const tenant = await this.prisma.tenant.findUnique({
        where: { slug: input.tenantSlug },
      });
      if (!tenant || !tenant.isActive) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const user = await this.prisma.user.findUnique({
        where: {
          tenantId_email: {
            tenantId: tenant.id,
            email: input.email,
          },
        },
        include: { specialist: { select: { id: true } } },
      });
      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const passwordMatches = await verifyPassword(input.password, user.passwordHash);
      if (!passwordMatches) {
        throw new UnauthorizedException('Invalid credentials');
      }

      return { user, tenant };
    }

    const candidates = await this.prisma.user.findMany({
      where: {
        email: input.email,
        isActive: true,
        tenant: { isActive: true },
      },
      include: {
        tenant: true,
        specialist: { select: { id: true } },
      },
    });

    if (candidates.length === 0) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const matched: typeof candidates = [];
    for (const candidate of candidates) {
      if (await verifyPassword(input.password, candidate.passwordHash)) {
        matched.push(candidate);
      }
    }

    if (matched.length === 0) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (matched.length > 1) {
      throw new ConflictException({
        statusCode: 409,
        code: 'WORKSPACE_SELECTION_REQUIRED',
        message:
          'Tu correo pertenece a más de un negocio. Selecciona el espacio al que deseas ingresar.',
        workspaces: matched.map((item) => ({
          slug: item.tenant.slug,
          name: item.tenant.name,
          role: item.role,
        })),
      });
    }

    const [match] = matched;
    if (!match) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return { user: match, tenant: match.tenant };
  }

  private async signAccessToken(user: AuthUserWithSpecialist): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      tenantId: user.tenantId,
      email: user.email,
      role: user.role,
      specialistId: user.specialist?.id ?? null,
    });
  }

  private generateRefreshToken(): string {
    return randomBytes(48).toString('hex');
  }

  private computeRefreshExpiry(): Date {
    const days = this.configService.get('JWT_REFRESH_EXPIRES_DAYS', { infer: true });
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  private toAuthUser(user: AuthUserWithSpecialist): AuthUser {
    return {
      id: user.id,
      tenantId: user.tenantId,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      specialistId: user.specialist?.id ?? null,
    };
  }

  private toAuthTenant(tenant: Tenant): AuthTenant {
    return {
      id: tenant.id,
      slug: tenant.slug,
      name: tenant.name,
      industry: tenant.industry,
      timezone: tenant.timezone,
      currency: tenant.currency,
    };
  }
}
