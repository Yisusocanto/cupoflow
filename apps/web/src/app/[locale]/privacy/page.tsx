import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import type { AppLocale } from '@cupoflow/shared';
import { LegalDocument, LegalSection } from '@/components/legal/legal-document';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { PRIVACY_EMAIL, SITE_DOMAIN, SITE_URL } from '@/lib/legal';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'legal.privacy' });
  const enUrl = `${SITE_URL}/privacy`;
  const esUrl = `${SITE_URL}/es/privacidad`;

  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    alternates: {
      canonical: resolvedLocale === 'en' ? enUrl : esUrl,
      languages: { en: enUrl, es: esUrl, 'x-default': enUrl },
    },
  };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'legal.privacy' });

  return (
    <LegalDocument
      active="privacy"
      kicker={t('kicker')}
      title={t('title')}
      summary={t('summary')}
    >
      <LegalSection number="01" title={t('s1Title')}>
        <p>{t('s1p1')}</p>
        <p>{t('s1p2')}</p>
      </LegalSection>

      <LegalSection number="02" title={t('s2Title')}>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{t('s2b1')}</li>
          <li>{t('s2b2')}</li>
          <li>{t('s2b3')}</li>
        </ul>
      </LegalSection>

      <LegalSection number="03" title={t('s3Title')}>
        <p>{t('s3p1')}</p>
      </LegalSection>

      <LegalSection number="04" title={t('s4Title')}>
        <p>{t('s4p1', { domain: SITE_DOMAIN })}</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{t('s4b1')}</li>
          <li>{t('s4b2')}</li>
          <li>{t('s4b3')}</li>
        </ul>
      </LegalSection>

      <LegalSection number="05" title={t('s5Title')}>
        <p>{t('s5p1')}</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{t('s5b1')}</li>
          <li>{t('s5b2')}</li>
          <li>{t('s5b3')}</li>
        </ul>
      </LegalSection>

      <LegalSection number="06" title={t('s6Title')}>
        <p>{t('s6p1')}</p>
        <p>
          {t('s6p2Prefix')}{' '}
          <a
            href={`mailto:${PRIVACY_EMAIL}`}
            className="font-medium text-[var(--cf-accent)] hover:underline"
          >
            {PRIVACY_EMAIL}
          </a>
          {t('s6p2Middle')}{' '}
          <Link href="/terms" className="font-medium text-[var(--cf-accent)] hover:underline">
            {t('s6p2Link')}
          </Link>
          .
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
