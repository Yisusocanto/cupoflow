import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  AssignSpecialistServiceInput,
  CreateServiceInput,
  CreateSpecialistInput,
  CreateTimeOffBlockInput,
  ReplaceWorkingHoursInput,
  UpdateServiceInput,
  UpdateSpecialistInput,
} from '@cupoflow/shared';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listSpecialists(tenantId: string) {
    return this.prisma.specialist.findMany({
      where: { tenantId },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
      include: {
        specialistServices: {
          include: { service: true },
        },
      },
    });
  }

  async createSpecialist(tenantId: string, input: CreateSpecialistInput) {
    return this.prisma.specialist.create({
      data: {
        tenantId,
        name: input.name,
        title: input.title,
        colorHex: input.colorHex,
        isActive: input.isActive,
      },
    });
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

  async listTimeOffBlocks(tenantId: string, specialistId?: string) {
    return this.prisma.timeOffBlock.findMany({
      where: {
        tenantId,
        ...(specialistId ? { specialistId } : {}),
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
