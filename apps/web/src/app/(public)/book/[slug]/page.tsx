import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookingFlow } from '@/components/booking/booking-flow';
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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getTenantProfile(slug);

  if (!profile) {
    return {
      title: 'Negocio no encontrado',
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${SITE_URL}/book/${encodeURIComponent(profile.tenant.slug)}`;
  const title = `Reserva en ${profile.tenant.name}`;
  const description = buildBookingDescription(profile);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'CupoFlow',
      locale: 'es_ES',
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await getTenantProfile(slug);

  if (!profile) {
    notFound();
  }

  const canonicalUrl = `${SITE_URL}/book/${encodeURIComponent(profile.tenant.slug)}`;
  const jsonLd = buildBookingJsonLd(profile, canonicalUrl);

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
