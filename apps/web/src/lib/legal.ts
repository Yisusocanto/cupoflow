import type { AppLocale } from '@cupoflow/shared';

export const SITE_DOMAIN = 'cupoflow.tech';
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? `https://${SITE_DOMAIN}`;
export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? `soporte@${SITE_DOMAIN}`;
export const PRIVACY_EMAIL =
  process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? `privacidad@${SITE_DOMAIN}`;
export const LEGAL_UPDATED_DATE = '22 de diciembre de 2026';

export function getLegalUpdatedDate(locale: AppLocale): string {
  return locale === 'en' ? 'December 22, 2026' : '22 de diciembre de 2026';
}
