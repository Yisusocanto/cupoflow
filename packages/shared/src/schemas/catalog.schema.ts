import { z } from 'zod';

export const LOCAL_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

export const createSpecialistSchema = z.object({
  name: z.string().trim().min(2).max(120),
  title: z.string().trim().max(120).optional(),
  colorHex: z.string().regex(HEX_COLOR_REGEX, 'Color must be a 6-digit hex code').default('#0F766E'),
  isActive: z.boolean().default(true),
  scheduleTemplateId: z.string().uuid().optional(),
  serviceIds: z.array(z.string().uuid()).max(50).optional(),
  account: z
    .object({
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8).max(128),
    })
    .optional(),
});

export type CreateSpecialistInput = z.infer<typeof createSpecialistSchema>;

export const upsertSpecialistAccountSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().optional(),
    password: z.string().min(8).max(128).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpsertSpecialistAccountInput = z.infer<typeof upsertSpecialistAccountSchema>;

export const updateSpecialistSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    title: z.string().trim().max(120).nullable().optional(),
    colorHex: z.string().regex(HEX_COLOR_REGEX, 'Color must be a 6-digit hex code').optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateSpecialistInput = z.infer<typeof updateSpecialistSchema>;

export const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  durationMinutes: z.number().int().min(5).max(480),
  bufferMinutes: z.number().int().min(0).max(120).default(0),
  priceCents: z.number().int().min(0),
  currency: z.string().trim().toUpperCase().length(3).default('USD'),
  isActive: z.boolean().default(true),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(500).nullable().optional(),
    durationMinutes: z.number().int().min(5).max(480).optional(),
    bufferMinutes: z.number().int().min(0).max(120).optional(),
    priceCents: z.number().int().min(0).optional(),
    currency: z.string().trim().toUpperCase().length(3).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export const assignSpecialistServiceSchema = z.object({
  serviceId: z.string().uuid(),
  customDurationMinutes: z.number().int().min(5).max(480).nullable().optional(),
  customBufferMinutes: z.number().int().min(0).max(120).nullable().optional(),
  customPriceCents: z.number().int().min(0).nullable().optional(),
});

export type AssignSpecialistServiceInput = z.infer<typeof assignSpecialistServiceSchema>;

export const workingHourBlockSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startLocalTime: z.string().regex(LOCAL_TIME_REGEX, 'Expected HH:mm 24h format'),
    endLocalTime: z.string().regex(LOCAL_TIME_REGEX, 'Expected HH:mm 24h format'),
  })
  .refine((block) => block.startLocalTime < block.endLocalTime, {
    message: 'startLocalTime must be earlier than endLocalTime',
  });

export type WorkingHourBlockInput = z.infer<typeof workingHourBlockSchema>;

function addBlockOverlapIssues(
  blocks: readonly WorkingHourBlockInput[],
  ctx: z.RefinementCtx,
): void {
  const byDay = new Map<number, WorkingHourBlockInput[]>();
  for (const block of blocks) {
    const list = byDay.get(block.dayOfWeek) ?? [];
    list.push(block);
    byDay.set(block.dayOfWeek, list);
  }

  for (const [dayOfWeek, dayBlocks] of byDay.entries()) {
    const sorted = [...dayBlocks].sort((a, b) => a.startLocalTime.localeCompare(b.startLocalTime));
    for (let i = 1; i < sorted.length; i += 1) {
      const previous = sorted[i - 1];
      const current = sorted[i];
      if (previous && current && current.startLocalTime < previous.endLocalTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['blocks'],
          message: `Working hour blocks overlap on dayOfWeek ${dayOfWeek}`,
        });
        return;
      }
    }
  }
}

export const replaceWorkingHoursSchema = z
  .object({
    blocks: z.array(workingHourBlockSchema).max(42),
  })
  .superRefine((data, ctx) => {
    addBlockOverlapIssues(data.blocks, ctx);
  });

export type ReplaceWorkingHoursInput = z.infer<typeof replaceWorkingHoursSchema>;

export const createScheduleTemplateSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(240).optional(),
    blocks: z.array(workingHourBlockSchema).min(1).max(42),
  })
  .superRefine((data, ctx) => {
    addBlockOverlapIssues(data.blocks, ctx);
  });

export type CreateScheduleTemplateInput = z.infer<typeof createScheduleTemplateSchema>;

export const updateScheduleTemplateSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(240).nullable().optional(),
    blocks: z.array(workingHourBlockSchema).min(1).max(42).optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one field must be provided',
      });
    }
    if (data.blocks) {
      addBlockOverlapIssues(data.blocks, ctx);
    }
  });

export type UpdateScheduleTemplateInput = z.infer<typeof updateScheduleTemplateSchema>;

export const applyScheduleTemplateSchema = z.object({
  templateId: z.string().uuid(),
});

export type ApplyScheduleTemplateInput = z.infer<typeof applyScheduleTemplateSchema>;

export const scheduleTemplateItemSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  blocks: z.array(workingHourBlockSchema),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type ScheduleTemplateItem = z.infer<typeof scheduleTemplateItemSchema>;

export const createTimeOffBlockSchema = z
  .object({
    specialistId: z.string().uuid().nullable().optional(),
    startsAt: z.string().datetime(),
    endsAt: z.string().datetime(),
    reason: z.string().trim().max(240).optional(),
  })
  .refine((block) => new Date(block.startsAt).getTime() < new Date(block.endsAt).getTime(), {
    message: 'startsAt must be earlier than endsAt',
  });

export type CreateTimeOffBlockInput = z.infer<typeof createTimeOffBlockSchema>;
