import { z } from 'zod';

export const SUPPORTED_LOCALES = ['en', 'es'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: AppLocale = 'en';

export const appLocaleSchema = z.enum(SUPPORTED_LOCALES);

export function isAppLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function resolveAppLocale(
  value: unknown,
  fallback: AppLocale = DEFAULT_LOCALE,
): AppLocale {
  if (typeof value !== 'string') {
    return fallback;
  }
  const normalized = value.trim().toLowerCase();
  if (isAppLocale(normalized)) {
    return normalized;
  }
  const base = normalized.split('-')[0];
  if (base && isAppLocale(base)) {
    return base;
  }
  return fallback;
}
