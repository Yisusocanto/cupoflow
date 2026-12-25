import { useTranslations } from 'next-intl';
import { ArrowLeft } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { Link } from '@/i18n/navigation';

export default function LocaleNotFound() {
  const t = useTranslations('common.notFound');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--cf-bg)] px-5 text-center text-[var(--cf-ink)]">
      <div className="cf-plate max-w-md space-y-5 rounded-[24px] border border-[var(--cf-border)] p-8">
        <div className="flex justify-center">
          <BrandMark compact />
        </div>
        <span className="cf-kicker inline-block">{t('kicker')}</span>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
          {t('title')}
        </h1>
        <p className="text-sm leading-relaxed text-[var(--cf-ink-2)]">{t('description')}</p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-5 text-xs font-medium text-[var(--cf-accent-ink)] transition hover:brightness-110"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t('homeCta')}</span>
          </Link>
          <Link
            href="/demo"
            className="inline-flex h-10 items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
          >
            {t('demoCta')}
          </Link>
        </div>
      </div>
    </div>
  );
}
