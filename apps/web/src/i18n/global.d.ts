import type { routing } from './routing';
import type common from '../../messages/en/common.json';
import type landing from '../../messages/en/landing.json';
import type auth from '../../messages/en/auth.json';
import type demo from '../../messages/en/demo.json';
import type booking from '../../messages/en/booking.json';
import type dashboard from '../../messages/en/dashboard.json';
import type legal from '../../messages/en/legal.json';
import type seo from '../../messages/en/seo.json';

type Messages = {
  common: typeof common;
  landing: typeof landing;
  auth: typeof auth;
  demo: typeof demo;
  booking: typeof booking;
  dashboard: typeof dashboard;
  legal: typeof legal;
  seo: typeof seo;
};

declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: Messages;
  }
}
