'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck2, CheckCircle2, XCircle } from 'lucide-react';
import type { PublicOfferView, WaitlistOfferStatus } from '@cupoflow/shared';
import { PublicHeader } from '@/components/ui/public-header';
import { PoweredByFooter } from '@/components/booking/powered-by-footer';
import { ApiError, claimPublicOffer, declinePublicOffer } from '@/lib/api-client';
import { formatCurrency, formatDateInZone, formatTimeInZone } from '@/lib/format';

const OFFER_STATUS_META: Record<
  WaitlistOfferStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'Oferta activa',
    badgeClass:
      'bg-[var(--cf-solar-soft)] text-[var(--cf-solar)] border-[var(--cf-solar)]/30',
  },
  ACCEPTED: {
    label: 'Turno reclamado',
    badgeClass:
      'bg-[var(--cf-emerald-soft)] text-[var(--cf-emerald)] border-[var(--cf-emerald)]/30',
  },
  DECLINED: {
    label: 'Oferta rechazada',
    badgeClass:
      'bg-[var(--cf-surface-2)] text-[var(--cf-ink-2)] border-[var(--cf-border-strong)]',
  },
  EXPIRED: {
    label: 'Oferta expirada',
    badgeClass:
      'bg-[var(--cf-danger-soft)] text-[var(--cf-danger)] border-[var(--cf-danger)]/30',
  },
};

const DEFAULT_OFFER_WINDOW_MS = 15 * 60 * 1000;

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function ClaimOfferView({ initialOffer }: { initialOffer: PublicOfferView }) {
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
      const next = Math.max(0, new Date(offer.expiresAt).getTime() - Date.now());
      setRemainingMs(next);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [offer.expiresAt, offer.status]);

  const isExpiredOnClock = offer.status === 'PENDING' && remainingMs === 0;
  const effectiveStatus: WaitlistOfferStatus = isExpiredOnClock ? 'EXPIRED' : offer.status;
  const statusMeta = OFFER_STATUS_META[effectiveStatus];

  const fraction = Math.max(0, Math.min(1, remainingMs / DEFAULT_OFFER_WINDOW_MS));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fraction);
  const isUrgent = remainingMs > 0 && remainingMs < 3 * 60 * 1000;

  const handleClaim = async () => {
    setLoadingAction('claim');
    setError(null);
    try {
      const updated = await claimPublicOffer(offer.claimToken);
      setOffer(updated);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No pudimos reclamar este turno. Es posible que la oferta haya expirado.',
      );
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
      setError(err instanceof ApiError ? err.message : 'No pudimos rechazar la oferta.');
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader
        businessName={offer.tenant.name}
        actionHref={`/book/${offer.tenant.slug}`}
        actionLabel="Ver agenda pública"
      />

      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-6">
            <div>
              <span className="cf-kicker">Lista de espera prioritaria · {offer.tenant.name}</span>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)] sm:text-3xl">
                Se liberó un espacio para ti
              </h1>
            </div>

            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-medium ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          {effectiveStatus === 'PENDING' ? (
            <div
              className={`mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${
                isUrgent
                  ? 'border-[var(--cf-danger)]/50 bg-[var(--cf-danger-soft)]'
                  : 'border-[var(--cf-solar)]/40 bg-[var(--cf-solar-soft)]'
              }`}
            >
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]">
                  Ventana exclusiva HOLD
                </p>
                <p className="text-sm font-medium text-[var(--cf-ink)]">
                  Tu espacio está bloqueado físicamente mientras decides.
                </p>
              </div>

              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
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
                <span className="absolute font-mono text-sm font-bold tracking-tight text-[var(--cf-ink)] tabular-nums">
                  {formatCountdown(remainingMs)}
                </span>
              </div>
            </div>
          ) : null}

          {effectiveStatus === 'ACCEPTED' ? (
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-sm text-[var(--cf-ink)]">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--cf-emerald)]" />
              <span>Turno confirmado exitosamente. Tu espacio ya quedó reservado.</span>
            </div>
          ) : null}

          {effectiveStatus === 'EXPIRED' || effectiveStatus === 'DECLINED' ? (
            <div className="mt-6 flex items-center gap-3 rounded-2xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 text-sm text-[var(--cf-ink-2)]">
              <XCircle className="h-5 w-5 shrink-0" />
              <span>
                {effectiveStatus === 'EXPIRED'
                  ? 'El tiempo exclusivo para reclamar este espacio terminó y fue liberado al siguiente candidato.'
                  : 'Rechazaste esta oferta; el espacio pasó al siguiente cliente en la lista.'}
              </span>
            </div>
          ) : null}

          <dl className="mt-6 grid gap-3.5 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Servicio
              </dt>
              <dd className="mt-1 font-semibold text-[var(--cf-ink)]">{offer.service.name}</dd>
              <dd className="mt-1 font-mono text-xs text-[var(--cf-ink-2)] tabular-nums">
                {offer.service.durationMinutes} min ·{' '}
                {formatCurrency(offer.priceCentsSnapshot, offer.currency)}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Especialista
              </dt>
              <dd className="mt-1 flex items-center gap-2 font-semibold text-[var(--cf-ink)]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: offer.specialist.colorHex }}
                />
                {offer.specialist.name}
              </dd>
              {offer.specialist.title ? (
                <dd className="mt-1 text-xs text-[var(--cf-ink-2)]">{offer.specialist.title}</dd>
              ) : null}
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 sm:col-span-2">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Fecha y horario ({offer.tenant.timezone})
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2 font-semibold capitalize text-[var(--cf-ink)] tabular-nums">
                <CalendarCheck2 className="h-4 w-4 text-[var(--cf-accent)]" />
                <span>
                  {formatDateInZone(offer.startsAt, offer.tenant.timezone)} ·{' '}
                  {formatTimeInZone(offer.startsAt, offer.tenant.timezone)} –{' '}
                  {formatTimeInZone(offer.endsAt, offer.tenant.timezone)}
                </span>
              </dd>
              <dd className="mt-1 font-mono text-xs text-[var(--cf-ink-2)]">
                Cliente: {offer.customer.fullName} ({offer.customer.phone})
              </dd>
            </div>
          </dl>

          {error ? (
            <div className="mt-5 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-sm text-[var(--cf-danger)]">
              {error}
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {effectiveStatus === 'PENDING' ? (
              <>
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={handleClaim}
                  className="inline-flex items-center justify-center rounded-full bg-[var(--cf-accent)] px-6 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {loadingAction === 'claim' ? 'Confirmando turno...' : 'Reclamar este turno ahora'}
                </button>
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={handleDecline}
                  className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)] disabled:opacity-60"
                >
                  {loadingAction === 'decline' ? 'Liberando...' : 'Pasar esta oferta'}
                </button>
              </>
            ) : null}

            {effectiveStatus === 'ACCEPTED' ? (
              <Link
                href={`/manage/${offer.appointmentPublicToken}`}
                className="inline-flex items-center justify-center rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] transition hover:brightness-110"
              >
                Ver detalles de mi cita
              </Link>
            ) : null}

            <Link
              href={`/book/${offer.tenant.slug}`}
              className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
            >
              Ir a la agenda pública
            </Link>
          </div>
        </div>
        <PoweredByFooter source="claim_offer" tenantSlug={offer.tenant.slug} />
      </main>
    </div>
  );
}
