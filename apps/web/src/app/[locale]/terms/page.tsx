import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { LegalDocument, LegalSection } from '@/components/legal/legal-document';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { SITE_DOMAIN, SITE_URL, SUPPORT_EMAIL } from '@/lib/legal';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'legal.terms' });
  const enUrl = `${SITE_URL}/terms`;
  const esUrl = `${SITE_URL}/es/terminos`;

  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: resolvedLocale === 'en' ? enUrl : esUrl,
      languages: { en: enUrl, es: esUrl, 'x-default': enUrl },
    },
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'legal.terms' });

  return (
    <LegalDocument active="terms" kicker={t('kicker')} title={t('title')} summary={t('summary')}>
      <LegalSection number="01" title={t('s1Title')}>
        <p>{t('s1p1')}</p>
        <p>{t('s1p2')}</p>
      </LegalSection>

      <LegalSection number="02" title={t('s2Title')}>
        <p>{t('s2p1')}</p>
        <p>{t('s2p2')}</p>
      </LegalSection>

      <LegalSection number="03" title={t('s3Title')}>
        <p>{t('s3p1')}</p>
        <p>{t('s3p2')}</p>
      </LegalSection>

      <LegalSection number="04" title={t('s4Title')}>
        <p>{t('s4p1')}</p>
      </LegalSection>

      <LegalSection number="05" title={t('s5Title')}>
        <p>{t('s5p1', { domain: SITE_DOMAIN })}</p>
      </LegalSection>

      <LegalSection number="06" title={t('s6Title')}>
        <p>{t('s6p1')}</p>
      </LegalSection>

      <LegalSection number="07" title={t('s7Title')}>
        <p>{t('s7p1')}</p>
      </LegalSection>

      <LegalSection number="08" title={t('s8Title')}>
        <p>
          {t('s8p1Prefix')}{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-[var(--cf-accent)] hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          {t('s8p1Middle')}{' '}
          <Link href="/privacy" className="font-medium text-[var(--cf-accent)] hover:underline">
            {t('s8p1Link')}
          </Link>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
