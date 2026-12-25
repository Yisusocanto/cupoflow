import type { ConfigService } from '@nestjs/config';
import { z } from 'zod';

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
);

const optionalNonEmptyUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().url().optional(),
);

const webUrlListSchema = z
  .string()
  .min(1)
  .default('http://localhost:3000')
  .superRefine((value, ctx) => {
    const origins = value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (origins.length === 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'At least one valid URL is required' });
      return;
    }
    for (const origin of origins) {
      const check = z.string().url().safeParse(origin);
      if (!check.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid URL in WEB_URL: ${origin}`,
        });
      }
    }
  });

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().optional(),
    API_PORT: z.coerce.number().int().positive().default(3001),
    API_PUBLIC_URL: optionalNonEmptyUrl,
    WEB_URL: webUrlListSchema,
    DATABASE_URL: z.string().min(1),
    REDIS_URL: optionalNonEmptyString,
    REDIS_TLS_URL: optionalNonEmptyString,
    REDIS_TLS_REJECT_UNAUTHORIZED: z.enum(['true', 'false']).default('false'),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_ACCESS_EXPIRES_IN: z.string().min(1).default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(7),
    PASSWORD_RESET_EXPIRES_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
    TRUST_PROXY: z.enum(['true', 'false']).default('false'),
    COOKIE_DOMAIN: optionalNonEmptyString,
    EMAIL_PROVIDER: z.enum(['smtp', 'resend']).default('smtp'),
    EMAIL_FROM: optionalNonEmptyString,
    RESEND_API_KEY: optionalNonEmptyString,
    SMTP_HOST: z.string().min(1).default('localhost'),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_USER: optionalNonEmptyString,
    SMTP_PASS: optionalNonEmptyString,
    SMTP_SECURE: z.enum(['true', 'false']).default('false'),
    SMTP_FROM: z.string().min(1).default('CupoFlow <no-reply@cupoflow.local>'),
    TELEGRAM_BOT_TOKEN: optionalNonEmptyString,
    TELEGRAM_BOT_USERNAME: optionalNonEmptyString,
    TELEGRAM_WEBHOOK_SECRET: optionalNonEmptyString,
    TELEGRAM_WEBHOOK_URL: optionalNonEmptyUrl,
    QUEUES_WORKERS_ENABLED: z.enum(['true', 'false']).default('true'),
    DEMO_RESET_ENABLED: z.enum(['true', 'false']).default('true'),
    DEMO_TENANT_SLUG: z.string().min(1).default('clinica-aura'),
    DEMO_TENANT_SLUG_EN: z.string().min(1).default('aura-dental-clinic'),
    DEMO_RESET_CRON: z
      .string()
      .min(1)
      .default('0 4 * * *')
      .refine((val) => val.trim().split(/\s+/).length === 5, 'Must be a 5-field cron expression'),
    DEMO_RESET_TIMEZONE: z
      .string()
      .min(1)
      .default('America/Caracas')
      .refine((tz) => {
        try {
          Intl.DateTimeFormat(undefined, { timeZone: tz });
          return true;
        } catch {
          return false;
        }
      }, 'Must be a valid IANA timezone'),
  })
  .superRefine((env, ctx) => {
    if (!env.REDIS_URL && !env.REDIS_TLS_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['REDIS_URL'],
        message: 'Either REDIS_URL or REDIS_TLS_URL is required',
      });
    }
    if (env.EMAIL_PROVIDER === 'resend' && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['RESEND_API_KEY'],
        message: 'RESEND_API_KEY is required when EMAIL_PROVIDER=resend',
      });
    }
  });

export type EnvConfig = z.infer<typeof envSchema>;

export function parseWebUrlList(webUrl: string): string[] {
  return webUrl
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter((item) => item.length > 0);
}

export function getPrimaryWebUrl(webUrl: string): string {
  const [first] = parseWebUrlList(webUrl);
  return first ?? 'http://localhost:3000';
}

export function getAllowedCorsOrigins(webUrl: string): string | string[] {
  const origins = parseWebUrlList(webUrl);
  if (origins.length <= 1) {
    return origins[0] ?? 'http://localhost:3000';
  }
  return origins;
}

export function resolveRedisUrl(configService: ConfigService<EnvConfig, true>): string {
  const tlsUrl = configService.get('REDIS_TLS_URL', { infer: true });
  const plainUrl = configService.get('REDIS_URL', { infer: true });
  const resolved = tlsUrl ?? plainUrl;
  if (!resolved) {
    throw new Error('Either REDIS_URL or REDIS_TLS_URL must be configured');
  }
  return resolved;
}

export function resolveTelegramWebhookUrl(
  configService: ConfigService<EnvConfig, true>,
): string | undefined {
  const explicitUrl = configService.get('TELEGRAM_WEBHOOK_URL', { infer: true });
  if (explicitUrl) {
    return explicitUrl.replace(/\/+$/, '');
  }
  const apiPublicUrl = configService.get('API_PUBLIC_URL', { infer: true });
  if (apiPublicUrl) {
    return `${apiPublicUrl.replace(/\/+$/, '')}/api/v1/webhooks/telegram`;
  }
  return undefined;
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}
