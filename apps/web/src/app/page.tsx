import type { Metadata } from 'next';
import { CurtainFooter } from '@/components/landing/curtain-footer';
import { HeroStage } from '@/components/landing/hero-stage';
import { IndustriesShowcase } from '@/components/landing/industries-showcase';
import { LANDING_FAQS, LandingFaq } from '@/components/landing/landing-faq';
import { ProgressiveNavbar } from '@/components/landing/progressive-navbar';
import { RevenueCalculator } from '@/components/landing/revenue-calculator';
import { ScrollManifesto } from '@/components/landing/scroll-manifesto';
import { StickyRecoveryStory } from '@/components/landing/sticky-recovery-story';
import { serializeJsonLd } from '@/lib/booking-seo';
import { SITE_URL } from '@/lib/legal';

const SITE_DESCRIPTION =
  'Convierte cancelaciones de última hora en citas confirmadas automáticamente. Reservas 24/7, control de especialistas y lista de espera inteligente para clínicas, barberías y estudios.';

export const metadata: Metadata = {
  alternates: {
    canonical: SITE_URL,
  },
};

function buildSoftwareJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'CupoFlow',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url: SITE_URL,
    inLanguage: 'es',
    description: SITE_DESCRIPTION,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
    },
  };
}

function buildFaqJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: LANDING_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

export default function HomePage() {
  const softwareJsonLd = buildSoftwareJsonLd();
  const faqJsonLd = buildFaqJsonLd();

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
