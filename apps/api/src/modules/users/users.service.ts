import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateStaffUserInput,
  StaffUserItem,
  UpdateStaffUserInput,
} from '@cupoflow/shared';
import { DemoPolicyService } from '../../infrastructure/database/demo-policy.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { hashPassword } from '../auth/password-hasher';
import { isUniqueViolationError } from '../auth/prisma-auth.helpers';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly demoPolicy: DemoPolicyService,
  ) {}

  async list(tenantId: string): Promise<StaffUserItem[]> {
    const users = await this.prisma.user.findMany({
      where: { tenantId },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
      include: {
        specialist: {
          select: { id: true, name: true },
        },
      },
    });

    return users.map((user) => ({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt.toISOString(),
      specialist: user.specialist,
    }));
  }

  async create(tenantId: string, input: CreateStaffUserInput): Promise<StaffUserItem> {
    await this.demoPolicy.assertNotDemoTenant(
      tenantId,
      'La gestión de usuarios y credenciales está deshabilitada en el entorno demo.',
    );
    const passwordHash = await hashPassword(input.password);

    try {
      return await this.prisma.$transaction(async (tx) => {
        if (input.specialistId) {
          const specialist = await tx.specialist.findFirst({
            where: { id: input.specialistId, tenantId },
          });
          if (!specialist) {
            throw new NotFoundException('Specialist not found');
          }
          if (specialist.userId) {
            throw new ConflictException('El especialista ya está vinculado a otro usuario');
          }
        }

        const user = await tx.user.create({
          data: {
            tenantId,
            email: input.email,
            fullName: input.fullName,
            passwordHash,
            role: input.role,
          },
        });

        let specialist: { id: string; name: string } | null = null;
        if (input.specialistId) {
          const updatedSpec = await tx.specialist.update({
            where: { id: input.specialistId },
            data: { userId: user.id },
            select: { id: true, name: true },
          });
          specialist = updatedSpec;
        }

        return {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          isActive: user.isActive,
          createdAt: user.createdAt.toISOString(),
          specialist,
        };
      });
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Ya existe un usuario con ese correo en este negocio');
      }
      throw error;
    }
  }

  async update(
    tenantId: string,
    actorUserId: string,
    targetUserId: string,
    input: UpdateStaffUserInput,
  ): Promise<StaffUserItem> {
    await this.demoPolicy.assertNotDemoTenant(
      tenantId,
      'La gestión de usuarios y credenciales está deshabilitada en el entorno demo.',
    );
    const existing = await this.prisma.user.findFirst({
      where: { id: targetUserId, tenantId },
    });

    if (!existing) {
      throw new NotFoundException('Team member not found');
    }

    if (existing.role === 'OWNER') {
      throw new ForbiddenException('La cuenta OWNER no se puede modificar desde gestión de equipo');
    }

    if (
      actorUserId === targetUserId &&
      (input.isActive === false || (input.role !== undefined && input.role !== existing.role))
    ) {
      throw new BadRequestException('No puedes desactivar o cambiar tu propio rol');
    }

    const passwordHash = input.password ? await hashPassword(input.password) : undefined;

    return this.prisma.$transaction(async (tx) => {
      if (input.specialistId === null) {
        await tx.specialist.updateMany({
          where: { tenantId, userId: targetUserId },
          data: { userId: null },
        });
      } else if (typeof input.specialistId === 'string') {
        const targetSpec = await tx.specialist.findFirst({
          where: { id: input.specialistId, tenantId },
        });
        if (!targetSpec) {
          throw new NotFoundException('Specialist not found');
        }
        if (targetSpec.userId && targetSpec.userId !== targetUserId) {
          throw new ConflictException('El especialista ya está vinculado a otro usuario');
        }
        await tx.specialist.updateMany({
          where: { tenantId, userId: targetUserId, id: { not: targetSpec.id } },
          data: { userId: null },
        });
        await tx.specialist.update({
          where: { id: targetSpec.id },
          data: { userId: targetUserId },
        });
      }

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
          ...(input.role !== undefined ? { role: input.role } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          ...(passwordHash !== undefined ? { passwordHash } : {}),
        },
        include: {
          specialist: {
            select: { id: true, name: true },
          },
        },
      });

      if (input.isActive === false || passwordHash !== undefined) {
        await tx.refreshToken.updateMany({
          where: { tenantId, userId: targetUserId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        role: updated.role,
        isActive: updated.isActive,
        createdAt: updated.createdAt.toISOString(),
        specialist: updated.specialist,
      };
    });
  }
}
