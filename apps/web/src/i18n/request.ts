import type { AppLocale } from '@cupoflow/shared';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export async function loadMessages(locale: AppLocale) {
  const [common, landing, auth, demo, booking, dashboard, legal, seo] = await Promise.all([
    import(`../../messages/${locale}/common.json`).then((m) => m.default),
    import(`../../messages/${locale}/landing.json`).then((m) => m.default),
    import(`../../messages/${locale}/auth.json`).then((m) => m.default),
    import(`../../messages/${locale}/demo.json`).then((m) => m.default),
    import(`../../messages/${locale}/booking.json`).then((m) => m.default),
    import(`../../messages/${locale}/dashboard.json`).then((m) => m.default),
    import(`../../messages/${locale}/legal.json`).then((m) => m.default),
    import(`../../messages/${locale}/seo.json`).then((m) => m.default),
  ]);

  return {
    common,
    landing,
    auth,
    demo,
    booking,
    dashboard,
    legal,
    seo,
  };
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;

  return {
    locale,
    messages: await loadMessages(locale),
  };
});
