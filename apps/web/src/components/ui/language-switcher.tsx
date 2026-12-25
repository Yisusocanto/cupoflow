'use client';

import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale } from '@cupoflow/shared';
import { usePathname, useRouter } from '@/i18n/navigation';
import { translateComparisonSlug, translateVerticalSlug } from '@/lib/seo-pages';

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('common.language');
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();

  const switchTo = (nextLocale: AppLocale) => {
    if (nextLocale === locale) {
      return;
    }

    if (pathname === '/for/[slug]' && typeof params.slug === 'string') {
      const translatedSlug = translateVerticalSlug(params.slug, nextLocale);
      router.replace(
        { pathname: '/for/[slug]', params: { slug: translatedSlug } },
        { locale: nextLocale },
      );
      return;
    }

    if (pathname === '/compare/[slug]' && typeof params.slug === 'string') {
      const translatedSlug = translateComparisonSlug(params.slug, nextLocale);
      router.replace(
        { pathname: '/compare/[slug]', params: { slug: translatedSlug } },
        { locale: nextLocale },
      );
      return;
    }

    if (pathname === '/book/[slug]' && typeof params.slug === 'string') {
      router.replace(
        { pathname: '/book/[slug]', params: { slug: params.slug } },
        { locale: nextLocale },
      );
      return;
    }

    if (pathname === '/manage/[token]' && typeof params.token === 'string') {
      router.replace(
        { pathname: '/manage/[token]', params: { token: params.token } },
        { locale: nextLocale },
      );
      return;
    }

    if (pathname === '/claim/[token]' && typeof params.token === 'string') {
      router.replace(
        { pathname: '/claim/[token]', params: { token: params.token } },
        { locale: nextLocale },
      );
      return;
    }

    if (pathname === '/reset-password/[token]' && typeof params.token === 'string') {
      router.replace(
        { pathname: '/reset-password/[token]', params: { token: params.token } },
        { locale: nextLocale },
      );
      return;
    }

    router.replace(pathname as '/', { locale: nextLocale });
  };

  return (
    <div
      role="group"
      aria-label={t('label')}
      className={`inline-flex h-9 shrink-0 items-center rounded-full border border-[var(--cf-border)] bg-[var(--cf-surface)] p-0.5 shadow-[var(--cf-shadow-rest)] ${className}`}
    >
      <button
        type="button"
        onClick={() => switchTo('en')}
        aria-label={t('switchToEn')}
        aria-pressed={locale === 'en'}
        className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 font-mono text-[11px] font-semibold transition ${
          locale === 'en'
            ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
            : 'text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
        }`}
      >
        {t('en')}
      </button>
      <button
        type="button"
        onClick={() => switchTo('es')}
        aria-label={t('switchToEs')}
        aria-pressed={locale === 'es'}
        className={`inline-flex h-7 items-center justify-center rounded-full px-2.5 font-mono text-[11px] font-semibold transition ${
          locale === 'es'
            ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)]'
            : 'text-[var(--cf-ink-2)] hover:text-[var(--cf-ink)]'
        }`}
      >
        {t('es')}
      </button>
    </div>
  );
}
