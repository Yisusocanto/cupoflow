import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { BookingFlow } from '@/components/booking/booking-flow';
import { routing } from '@/i18n/routing';
import { fetchPublicTenantProfile } from '@/lib/api-client';
import {
  buildBookingDescription,
  buildBookingJsonLd,
  serializeJsonLd,
} from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';

export const dynamic = 'force-dynamic';

const getTenantProfile = cache(fetchPublicTenantProfile);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'booking.bookPage' });
  const profile = await getTenantProfile(slug);

  if (!profile) {
    return {
      title: t('notFoundTitle'),
      robots: { index: false, follow: false },
    };
  }

  const encodedSlug = encodeURIComponent(profile.tenant.slug);
  const enUrl = `${SITE_URL}/book/${encodedSlug}`;
  const esUrl = `${SITE_URL}/es/book/${encodedSlug}`;
  const canonicalUrl = resolvedLocale === 'en' ? enUrl : esUrl;
  const title = t('metaTitle', { name: profile.tenant.name });
  const description = buildBookingDescription(profile, resolvedLocale);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      languages: { en: enUrl, es: esUrl, 'x-default': enUrl },
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'CupoFlow',
      locale: resolvedLocale === 'en' ? 'en_US' : 'es_ES',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicBookPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const profile = await getTenantProfile(slug);
  if (!profile) {
    notFound();
  }

  const encodedSlug = encodeURIComponent(profile.tenant.slug);
  const canonicalUrl =
    resolvedLocale === 'en'
      ? `${SITE_URL}/book/${encodedSlug}`
      : `${SITE_URL}/es/book/${encodedSlug}`;
  const jsonLd = buildBookingJsonLd(profile, canonicalUrl, resolvedLocale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <BookingFlow profile={profile} />
    </>
  );
}
