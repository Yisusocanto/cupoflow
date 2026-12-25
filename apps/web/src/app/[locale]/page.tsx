import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { CurtainFooter } from '@/components/landing/curtain-footer';
import { HeroStage } from '@/components/landing/hero-stage';
import { IndustriesShowcase } from '@/components/landing/industries-showcase';
import { LandingFaq } from '@/components/landing/landing-faq';
import { ProgressiveNavbar } from '@/components/landing/progressive-navbar';
import { RevenueCalculator } from '@/components/landing/revenue-calculator';
import { ScrollManifesto } from '@/components/landing/scroll-manifesto';
import { StickyRecoveryStory } from '@/components/landing/sticky-recovery-story';
import { routing } from '@/i18n/routing';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';

const FAQ_KEYS = ['0', '1', '2', '3', '4', '5'] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const canonical = resolvedLocale === 'en' ? SITE_URL : `${SITE_URL}/es`;

  return {
    alternates: {
      canonical,
      languages: {
        en: SITE_URL,
        es: `${SITE_URL}/es`,
        'x-default': SITE_URL,
      },
    },
  };
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const [tMeta, tFaq] = await Promise.all([
    getTranslations({ locale: resolvedLocale, namespace: 'common.metadata' }),
    getTranslations({ locale: resolvedLocale, namespace: 'landing.faq' }),
  ]);

  const pageUrl = resolvedLocale === 'en' ? SITE_URL : `${SITE_URL}/es`;
  const softwareJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'CupoFlow',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: pageUrl,
    inLanguage: resolvedLocale,
    description: tMeta('description'),
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };

  const faqJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_KEYS.map((key) => ({
      '@type': 'Question',
      name: tFaq(`items.${key}.question`),
      acceptedAnswer: {
        '@type': 'Answer',
        text: tFaq(`items.${key}.answer`),
      },
    })),
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(softwareJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <ProgressiveNavbar />
      <main>
        <HeroStage />
        <ScrollManifesto />
        <StickyRecoveryStory />
        <RevenueCalculator />
        <IndustriesShowcase />
        <LandingFaq />
      </main>
      <CurtainFooter />
    </div>
  );
}
