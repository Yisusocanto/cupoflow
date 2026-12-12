import { Injectable, NotFoundException } from '@nestjs/common';
import type { CreateCustomerInput, UpdateCustomerInput } from '@cupoflow/shared';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string, search?: string) {
    const query = search?.trim();
    return this.prisma.customer.findMany({
      where: {
        tenantId,
        ...(query
          ? {
              OR: [
                { fullName: { contains: query, mode: 'insensitive' } },
                { phone: { contains: query } },
                { email: { contains: query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(tenantId: string, customerId: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id: customerId, tenantId },
      include: {
        appointments: {
          orderBy: { startsAt: 'desc' },
          take: 20,
          select: {
            id: true,
            startsAt: true,
            endsAt: true,
            status: true,
            priceCentsSnapshot: true,
            currency: true,
            notes: true,
            publicToken: true,
            specialist: { select: { id: true, name: true, colorHex: true } },
            service: { select: { id: true, name: true, durationMinutes: true } },
          },
        },
        waitlistEntries: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            preferredDate: true,
            windowStartLocal: true,
            windowEndLocal: true,
            status: true,
            service: { select: { id: true, name: true } },
            preferredSpecialist: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!customer) {
      throw new NotFoundException('Customer not found');
    }
    return customer;
  }

  async create(tenantId: string, input: CreateCustomerInput) {
    return this.prisma.customer.create({
      data: {
        tenantId,
        fullName: input.fullName,
        phone: input.phone,
        email: input.email,
        telegramChatId: input.telegramChatId,
      },
    });
  }

  async update(tenantId: string, customerId: string, input: UpdateCustomerInput) {
    await this.getById(tenantId, customerId);
    return this.prisma.customer.update({
      where: { id: customerId },
      data: {
        ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(input.telegramChatId !== undefined ? { telegramChatId: input.telegramChatId } : {}),
      },
    });
  }
}
