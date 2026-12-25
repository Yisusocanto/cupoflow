import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';

const FAQ_KEYS = ['0', '1', '2', '3', '4', '5'] as const;

export function LandingFaq() {
  const t = useTranslations('landing.faq');

  return (
    <section
      id="preguntas"
      className="relative scroll-mt-16 border-t border-dashed border-[var(--cf-border-strong)] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-4xl px-5 sm:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="cf-kicker">{t('kicker')}</span>
          <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.06] font-semibold tracking-[-0.032em] text-balance text-[var(--cf-ink)]">
            {t('title')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:text-base">
            {t('subtitle')}
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_KEYS.map((key) => (
            <details
              key={key}
              className="group cf-card rounded-[18px] border border-[var(--cf-border)] transition open:border-[var(--cf-border-strong)] open:bg-[var(--cf-surface)]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-semibold tracking-[-0.015em] text-[var(--cf-ink)] marker:content-none sm:px-6 sm:py-5 [&::-webkit-details-marker]:hidden">
                <span>{t(`items.${key}.question`)}</span>
                <ChevronDown
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[var(--cf-ink-3)] transition-transform duration-200 group-open:rotate-180 group-open:text-[var(--cf-accent)]"
                />
              </summary>
              <div className="border-t border-dashed border-[var(--cf-border)] px-5 pt-4 pb-5 text-sm leading-relaxed text-[var(--cf-ink-2)] sm:px-6">
                {t(`items.${key}.answer`)}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
