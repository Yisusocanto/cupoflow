'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, XCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale, PublicOfferView, WaitlistOfferStatus } from '@cupoflow/shared';
import { PoweredByFooter } from '@/components/booking/powered-by-footer';
import { PublicHeader } from '@/components/ui/public-header';
import { Link } from '@/i18n/navigation';
import { ApiError, claimPublicOffer, declinePublicOffer } from '@/lib/api-client';
import { formatCurrency, formatDateInZone, formatTimeInZone } from '@/lib/format';

const OFFER_BADGE_CLASSES: Record<WaitlistOfferStatus, string> = {
  PENDING: 'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  ACCEPTED: 'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/30',
  DECLINED: 'bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] border-[var(--cf-border-strong)]',
  EXPIRED: 'bg-[var(--cf-danger-soft)] text-[var(--cf-danger)] border-[var(--cf-danger)]/30',
};

const DEFAULT_OFFER_WINDOW_MS = 15 * 60 * 1000;

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function ClaimOfferView({ initialOffer }: { initialOffer: PublicOfferView }) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('booking.claim');

  const [offer, setOffer] = useState<PublicOfferView>(initialOffer);
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, new Date(initialOffer.expiresAt).getTime() - Date.now()),
  );
  const [loadingAction, setLoadingAction] = useState<'claim' | 'decline' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (offer.status !== 'PENDING') {
      return;
    }

    const updateTimer = () => {
      setRemainingMs(Math.max(0, new Date(offer.expiresAt).getTime() - Date.now()));
    };

    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [offer.expiresAt, offer.status]);

  const isExpiredOnClock = offer.status === 'PENDING' && remainingMs === 0;
  const effectiveStatus: WaitlistOfferStatus = isExpiredOnClock ? 'EXPIRED' : offer.status;

  const fraction = Math.max(0, Math.min(1, remainingMs / DEFAULT_OFFER_WINDOW_MS));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fraction);
  const isUrgent = remainingMs > 0 && remainingMs < 3 * 60 * 1000;

  const titleKey =
    effectiveStatus === 'PENDING'
      ? 'titlePending'
      : effectiveStatus === 'ACCEPTED'
        ? 'titleAccepted'
        : effectiveStatus === 'DECLINED'
          ? 'titleDeclined'
          : 'titleExpired';
  const kickerKey =
    effectiveStatus === 'PENDING'
      ? 'kickerPending'
      : effectiveStatus === 'ACCEPTED'
        ? 'kickerAccepted'
        : effectiveStatus === 'DECLINED'
          ? 'kickerDeclined'
          : 'kickerExpired';
  const subtitleKey =
    effectiveStatus === 'PENDING'
      ? 'subtitlePending'
      : effectiveStatus === 'ACCEPTED'
        ? 'subtitleAccepted'
        : effectiveStatus === 'DECLINED'
          ? 'subtitleDeclined'
          : 'subtitleExpired';

  const handleClaim = async () => {
    setLoadingAction('claim');
    setError(null);
    try {
      const updated = await claimPublicOffer(offer.claimToken);
      setOffer(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('claimErrorFallback'));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleDecline = async () => {
    setLoadingAction('decline');
    setError(null);
    try {
      const updated = await declinePublicOffer(offer.claimToken);
      setOffer(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('declineErrorFallback'));
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader businessName={offer.tenant.name} bookingSlug={offer.tenant.slug} />

      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="cf-plate rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-6">
            <div className="space-y-2">
              <span
                className={`inline-flex rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${OFFER_BADGE_CLASSES[effectiveStatus]}`}
              >
                {t(kickerKey)}
              </span>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                {t(titleKey)}
              </h1>
              <p className="text-sm text-[var(--cf-ink-2)]">{t(subtitleKey)}</p>
            </div>

            {effectiveStatus === 'PENDING' ? (
              <div className="flex flex-col items-center">
                <div className="relative flex h-20 w-20 items-center justify-center">
                  <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" aria-hidden="true">
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke="var(--cf-border-strong)"
                      strokeWidth="5"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      fill="none"
                      stroke={isUrgent ? 'var(--cf-danger)' : 'var(--cf-solar)'}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                    />
                  </svg>
                  <span className="absolute font-mono text-sm font-bold tabular-nums text-[var(--cf-ink)]">
                    {formatCountdown(remainingMs)}
                  </span>
                </div>
                <span className="mt-1 font-mono text-[10px] uppercase text-[var(--cf-ink-3)]">
                  {t('countdownLabel')}
                </span>
              </div>
            ) : null}
          </div>

          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('serviceLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[var(--cf-ink)]">
                {offer.service.name}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('specialistLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[var(--cf-ink)]">
                {offer.specialist.name}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('dateLabel')}
              </dt>
              <dd className="mt-1 text-sm font-semibold capitalize text-[var(--cf-ink)]">
                {formatDateInZone(offer.startsAt, offer.tenant.timezone, locale)}
              </dd>
            </div>
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('timeLabel')} · {t('priceLabel')}
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--cf-ink)]">
                {formatTimeInZone(offer.startsAt, offer.tenant.timezone, locale)} ·{' '}
                {formatCurrency(offer.priceCentsSnapshot, offer.currency, locale)}
              </dd>
            </div>
          </dl>

          {error ? (
            <div className="mt-5 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
              {error}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            {effectiveStatus === 'PENDING' ? (
              <>
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => void handleClaim()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-emerald)] px-6 py-3 text-sm font-medium text-white shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  <span>{loadingAction === 'claim' ? t('claiming') : t('claimButton')}</span>
                </button>
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => void handleDecline()}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-3 text-sm font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-danger)] hover:text-[var(--cf-danger)] disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  <span>{loadingAction === 'decline' ? t('declining') : t('declineButton')}</span>
                </button>
              </>
            ) : effectiveStatus === 'ACCEPTED' ? (
              <Link
                href={{
                  pathname: '/manage/[token]',
                  params: { token: offer.appointmentPublicToken },
                }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-emerald)] px-6 py-3 text-sm font-medium text-white shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{t('manageButton')}</span>
              </Link>
            ) : (
              <Link
                href={{ pathname: '/book/[slug]', params: { slug: offer.tenant.slug } }}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-6 py-3 text-sm font-medium text-[var(--cf-surface)] transition hover:opacity-90"
              >
                <span>{t('bookRegular')}</span>
              </Link>
            )}
          </div>
        </div>

        <PoweredByFooter source="claim_offer" tenantSlug={offer.tenant.slug} />
      </main>
    </div>
  );
}
