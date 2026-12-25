import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@cupoflow/shared';
import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: SUPPORTED_LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  localePrefix: 'as-needed',
  localeDetection: true,
  pathnames: {
    '/': '/',
    '/demo': '/demo',
    '/login': '/login',
    '/register': '/register',
    '/forgot-password': '/forgot-password',
    '/reset-password/[token]': '/reset-password/[token]',
    '/book/[slug]': '/book/[slug]',
    '/manage/[token]': '/manage/[token]',
    '/claim/[token]': '/claim/[token]',
    '/dashboard': '/dashboard',
    '/dashboard/analytics': '/dashboard/analytics',
    '/dashboard/customers': '/dashboard/customers',
    '/dashboard/my-schedule': '/dashboard/my-schedule',
    '/dashboard/services': '/dashboard/services',
    '/dashboard/settings': '/dashboard/settings',
    '/dashboard/specialists': '/dashboard/specialists',
    '/dashboard/team': '/dashboard/team',
    '/dashboard/waitlist': '/dashboard/waitlist',
    '/cancellation-calculator': {
      en: '/cancellation-calculator',
      es: '/calculadora-cancelaciones',
    },
    '/for/[slug]': {
      en: '/for/[slug]',
      es: '/para/[slug]',
    },
    '/compare/[slug]': {
      en: '/compare/[slug]',
      es: '/comparar/[slug]',
    },
    '/privacy': {
      en: '/privacy',
      es: '/privacidad',
    },
    '/terms': {
      en: '/terms',
      es: '/terminos',
    },
  },
});
