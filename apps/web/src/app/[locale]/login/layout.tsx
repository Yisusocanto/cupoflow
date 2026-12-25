import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/legal';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'auth.login' });
  const enUrl = `${SITE_URL}/login`;
  const esUrl = `${SITE_URL}/es/login`;

  return {
    title: t('title'),
    description: t('subtitle'),
    alternates: {
      canonical: resolvedLocale === 'en' ? enUrl : esUrl,
      languages: { en: enUrl, es: esUrl, 'x-default': enUrl },
    },
    openGraph: {
      title: `${t('title')} | CupoFlow`,
      description: t('subtitle'),
      url: resolvedLocale === 'en' ? enUrl : esUrl,
      siteName: 'CupoFlow',
      locale: resolvedLocale === 'en' ? 'en_US' : 'es_ES',
      type: 'website',
    },
  };
}

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
