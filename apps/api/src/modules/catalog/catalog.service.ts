import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  workingHourBlockSchema,
  type AssignSpecialistServiceInput,
  type CreateScheduleTemplateInput,
  type CreateServiceInput,
  type CreateSpecialistInput,
  type CreateTimeOffBlockInput,
  type ReplaceWorkingHoursInput,
  type ScheduleTemplateItem,
  type UpdateScheduleTemplateInput,
  type UpdateServiceInput,
  type UpdateSpecialistInput,
  type UpsertSpecialistAccountInput,
} from '@cupoflow/shared';
import { DemoPolicyService } from '../../infrastructure/database/demo-policy.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { hashPassword } from '../auth/password-hasher';
import { isUniqueViolationError } from '../auth/prisma-auth.helpers';

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly demoPolicy: DemoPolicyService,
  ) {}

  async listSpecialists(tenantId: string, scopedSpecialistId?: string | null) {
    if (scopedSpecialistId === null) {
      return [];
    }

    return this.prisma.specialist.findMany({
      where: {
        tenantId,
        ...(typeof scopedSpecialistId === 'string' ? { id: scopedSpecialistId } : {}),
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: {
        specialistServices: {
          include: { service: true },
        },
        user: {
          select: { id: true, email: true, isActive: true },
        },
      },
    });
  }

  async createSpecialist(tenantId: string, input: CreateSpecialistInput) {
    if (input.account) {
      await this.demoPolicy.assertNotDemoTenant(
        tenantId,
        'No se pueden crear cuentas de acceso en el entorno demo.',
      );
    }
    const passwordHash = input.account ? await hashPassword(input.account.password) : undefined;
    const uniqueServiceIds = input.serviceIds ? [...new Set(input.serviceIds)] : [];

    try {
      return await this.prisma.$transaction(async (tx) => {
        let templateBlocks: Array<{ dayOfWeek: number; startLocalTime: string; endLocalTime: string }> =
          [];
        if (input.scheduleTemplateId) {
          const template = await tx.scheduleTemplate.findFirst({
            where: { id: input.scheduleTemplateId, tenantId },
          });
          if (!template) {
            throw new NotFoundException('Schedule template not found');
          }
          templateBlocks = workingHourBlockSchema.array().parse(template.blocks);
        }

        if (uniqueServiceIds.length > 0) {
          const validServicesCount = await tx.service.count({
            where: { tenantId, id: { in: uniqueServiceIds } },
          });
          if (validServicesCount !== uniqueServiceIds.length) {
            throw new NotFoundException('One or more selected services were not found');
          }
        }

        let userId: string | undefined;
        if (input.account && passwordHash) {
          const createdUser = await tx.user.create({
            data: {
              tenantId,
              email: input.account.email,
              fullName: input.name,
              passwordHash,
              role: 'SPECIALIST',
            },
          });
          userId = createdUser.id;
        }

        const specialist = await tx.specialist.create({
          data: {
            tenantId,
            userId,
            name: input.name,
            title: input.title,
            colorHex: input.colorHex,
            isActive: input.isActive,
          },
        });

        if (uniqueServiceIds.length > 0) {
          await tx.specialistService.createMany({
            data: uniqueServiceIds.map((serviceId) => ({
              tenantId,
              specialistId: specialist.id,
              serviceId,
            })),
          });
        }

        if (templateBlocks.length > 0) {
          await tx.workingHour.createMany({
            data: templateBlocks.map((block) => ({
              tenantId,
              specialistId: specialist.id,
              dayOfWeek: block.dayOfWeek,
              startLocalTime: block.startLocalTime,
              endLocalTime: block.endLocalTime,
            })),
          });
        }

        return tx.specialist.findUniqueOrThrow({
          where: { id: specialist.id },
          include: {
            specialistServices: {
              include: { service: true },
            },
            user: {
              select: { id: true, email: true, isActive: true },
            },
          },
        });
      });
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Ya existe un usuario con ese correo en este negocio');
      }
      throw error;
    }
  }

  async upsertSpecialistAccount(
    tenantId: string,
    specialistId: string,
    input: UpsertSpecialistAccountInput,
  ) {
    await this.demoPolicy.assertNotDemoTenant(
      tenantId,
      'No se pueden crear ni modificar credenciales en el entorno demo.',
    );
    const specialist = await this.prisma.specialist.findFirst({
      where: { id: specialistId, tenantId },
      include: { user: true },
    });
    if (!specialist) {
      throw new NotFoundException('Specialist not found');
    }

    const passwordHash = input.password ? await hashPassword(input.password) : undefined;

    try {
      return await this.prisma.$transaction(async (tx) => {
        if (!specialist.user) {
          if (!input.email || !passwordHash) {
            throw new BadRequestException(
              'Se requiere correo y contraseña inicial para crear la cuenta del especialista',
            );
          }
          const createdUser = await tx.user.create({
            data: {
              tenantId,
              email: input.email,
              fullName: specialist.name,
              passwordHash,
              role: 'SPECIALIST',
              isActive: input.isActive ?? true,
            },
          });
          await tx.specialist.update({
            where: { id: specialist.id },
            data: { userId: createdUser.id },
          });
          return {
            id: createdUser.id,
            email: createdUser.email,
            isActive: createdUser.isActive,
          };
        }

        const updatedUser = await tx.user.update({
          where: { id: specialist.user.id },
          data: {
            ...(input.email !== undefined ? { email: input.email } : {}),
            ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
            ...(passwordHash !== undefined ? { passwordHash } : {}),
          },
        });

        if (input.isActive === false || passwordHash !== undefined) {
          await tx.refreshToken.updateMany({
            where: { tenantId, userId: updatedUser.id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

        return {
          id: updatedUser.id,
          email: updatedUser.email,
          isActive: updatedUser.isActive,
        };
      });
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Ya existe un usuario con ese correo en este negocio');
      }
      throw error;
    }
  }

  async updateSpecialist(tenantId: string, specialistId: string, input: UpdateSpecialistInput) {
    await this.assertSpecialistExists(tenantId, specialistId);
    return this.prisma.specialist.update({
      where: { id: specialistId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.colorHex !== undefined ? { colorHex: input.colorHex } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async assignServiceToSpecialist(
    tenantId: string,
    specialistId: string,
    input: AssignSpecialistServiceInput,
  ) {
    await Promise.all([
      this.assertSpecialistExists(tenantId, specialistId),
      this.assertServiceExists(tenantId, input.serviceId),
    ]);

    return this.prisma.specialistService.upsert({
      where: {
        specialistId_serviceId: {
          specialistId,
          serviceId: input.serviceId,
        },
      },
      update: {
        customDurationMinutes: input.customDurationMinutes ?? null,
        customBufferMinutes: input.customBufferMinutes ?? null,
        customPriceCents: input.customPriceCents ?? null,
      },
      create: {
        tenantId,
        specialistId,
        serviceId: input.serviceId,
        customDurationMinutes: input.customDurationMinutes ?? null,
        customBufferMinutes: input.customBufferMinutes ?? null,
        customPriceCents: input.customPriceCents ?? null,
      },
      include: { service: true },
    });
  }

  async unassignServiceFromSpecialist(
    tenantId: string,
    specialistId: string,
    serviceId: string,
  ): Promise<void> {
    const deleted = await this.prisma.specialistService.deleteMany({
      where: { tenantId, specialistId, serviceId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException('Service assignment not found for specialist');
    }
  }

  async listServices(tenantId: string) {
    return this.prisma.service.findMany({
      where: { tenantId },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
  }

  async createService(tenantId: string, input: CreateServiceInput) {
    return this.prisma.service.create({
      data: {
        tenantId,
        name: input.name,
        description: input.description,
        durationMinutes: input.durationMinutes,
        bufferMinutes: input.bufferMinutes,
        priceCents: input.priceCents,
        currency: input.currency,
        isActive: input.isActive,
      },
    });
  }

  async updateService(tenantId: string, serviceId: string, input: UpdateServiceInput) {
    await this.assertServiceExists(tenantId, serviceId);
    return this.prisma.service.update({
      where: { id: serviceId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.durationMinutes !== undefined ? { durationMinutes: input.durationMinutes } : {}),
        ...(input.bufferMinutes !== undefined ? { bufferMinutes: input.bufferMinutes } : {}),
        ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
        ...(input.currency !== undefined ? { currency: input.currency } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
    });
  }

  async getWorkingHours(tenantId: string, specialistId: string) {
    await this.assertSpecialistExists(tenantId, specialistId);
    return this.prisma.workingHour.findMany({
      where: { tenantId, specialistId },
      orderBy: [{ dayOfWeek: 'asc' }, { startLocalTime: 'asc' }],
    });
  }

  async replaceWorkingHours(
    tenantId: string,
    specialistId: string,
    input: ReplaceWorkingHoursInput,
  ) {
    await this.assertSpecialistExists(tenantId, specialistId);

    return this.prisma.$transaction(async (tx) => {
      await tx.workingHour.deleteMany({
        where: { tenantId, specialistId },
      });

      if (input.blocks.length > 0) {
        await tx.workingHour.createMany({
          data: input.blocks.map((block) => ({
            tenantId,
            specialistId,
            dayOfWeek: block.dayOfWeek,
            startLocalTime: block.startLocalTime,
            endLocalTime: block.endLocalTime,
          })),
        });
      }

      return tx.workingHour.findMany({
        where: { tenantId, specialistId },
        orderBy: [{ dayOfWeek: 'asc' }, { startLocalTime: 'asc' }],
      });
    });
  }

  async listTimeOffBlocks(
    tenantId: string,
    specialistId?: string,
    includeGlobalForSpecialist = false,
  ) {
    return this.prisma.timeOffBlock.findMany({
      where: {
        tenantId,
        ...(specialistId
          ? includeGlobalForSpecialist
            ? { OR: [{ specialistId: null }, { specialistId }] }
            : { specialistId }
          : {}),
      },
      orderBy: { startsAt: 'asc' },
    });
  }

  async createTimeOffBlock(tenantId: string, input: CreateTimeOffBlockInput) {
    if (input.specialistId) {
      await this.assertSpecialistExists(tenantId, input.specialistId);
    }

    return this.prisma.timeOffBlock.create({
      data: {
        tenantId,
        specialistId: input.specialistId ?? null,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
        reason: input.reason,
      },
    });
  }

  async deleteTimeOffBlock(tenantId: string, blockId: string): Promise<void> {
    const deleted = await this.prisma.timeOffBlock.deleteMany({
      where: { id: blockId, tenantId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException('Time-off block not found');
    }
  }

  async listScheduleTemplates(tenantId: string): Promise<ScheduleTemplateItem[]> {
    const rows = await this.prisma.scheduleTemplate.findMany({
      where: { tenantId },
      orderBy: { name: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      tenantId: row.tenantId,
      name: row.name,
      description: row.description,
      blocks: workingHourBlockSchema.array().parse(row.blocks),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createScheduleTemplate(
    tenantId: string,
    input: CreateScheduleTemplateInput,
  ): Promise<ScheduleTemplateItem> {
    try {
      const created = await this.prisma.scheduleTemplate.create({
        data: {
          tenantId,
          name: input.name,
          description: input.description,
          blocks: input.blocks as unknown as Prisma.InputJsonValue,
        },
      });
      return {
        id: created.id,
        tenantId: created.tenantId,
        name: created.name,
        description: created.description,
        blocks: workingHourBlockSchema.array().parse(created.blocks),
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      };
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Ya existe una plantilla con ese nombre');
      }
      throw error;
    }
  }

  async updateScheduleTemplate(
    tenantId: string,
    templateId: string,
    input: UpdateScheduleTemplateInput,
  ): Promise<ScheduleTemplateItem> {
    const existing = await this.prisma.scheduleTemplate.findFirst({
      where: { id: templateId, tenantId },
    });
    if (!existing) {
      throw new NotFoundException('Schedule template not found');
    }

    try {
      const updated = await this.prisma.scheduleTemplate.update({
        where: { id: existing.id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.blocks !== undefined
            ? { blocks: input.blocks as unknown as Prisma.InputJsonValue }
            : {}),
        },
      });
      return {
        id: updated.id,
        tenantId: updated.tenantId,
        name: updated.name,
        description: updated.description,
        blocks: workingHourBlockSchema.array().parse(updated.blocks),
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (error) {
      if (isUniqueViolationError(error)) {
        throw new ConflictException('Ya existe una plantilla con ese nombre');
      }
      throw error;
    }
  }

  async deleteScheduleTemplate(tenantId: string, templateId: string): Promise<void> {
    const deleted = await this.prisma.scheduleTemplate.deleteMany({
      where: { id: templateId, tenantId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException('Schedule template not found');
    }
  }

  async applyScheduleTemplateToSpecialist(
    tenantId: string,
    specialistId: string,
    templateId: string,
  ) {
    const template = await this.prisma.scheduleTemplate.findFirst({
      where: { id: templateId, tenantId },
    });
    if (!template) {
      throw new NotFoundException('Schedule template not found');
    }
    const blocks = workingHourBlockSchema.array().parse(template.blocks);
    return this.replaceWorkingHours(tenantId, specialistId, { blocks });
  }

  private async assertSpecialistExists(tenantId: string, specialistId: string): Promise<void> {
    const exists = await this.prisma.specialist.findFirst({
      where: { id: specialistId, tenantId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException('Specialist not found');
    }
  }

  private async assertServiceExists(tenantId: string, serviceId: string): Promise<void> {
    const exists = await this.prisma.service.findFirst({
      where: { id: serviceId, tenantId },
      select: { id: true },
    });
    if (!exists) {
      throw new NotFoundException('Service not found');
    }
  }
}
