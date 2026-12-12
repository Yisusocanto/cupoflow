'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck2, CheckCircle2, Clock, Sparkles, XCircle } from 'lucide-react';
import type { PublicOfferView, WaitlistOfferStatus } from '@cupoflow/shared';
import { ApiError, claimPublicOffer, declinePublicOffer } from '@/lib/api-client';
import { formatCurrency, formatDateInZone, formatTimeInZone } from '@/lib/format';

const OFFER_STATUS_META: Record<
  WaitlistOfferStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'Oferta activa',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  ACCEPTED: {
    label: 'Turno reclamado',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  DECLINED: {
    label: 'Oferta rechazada',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  EXPIRED: {
    label: 'Oferta expirada',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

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
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-teal-700">
              <Sparkles className="h-3.5 w-3.5" />
              Lista de espera prioritaria · {offer.tenant.name}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">
              Se liberó un espacio para ti
            </h1>
          </div>

          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
        </div>

        {effectiveStatus === 'PENDING' ? (
          <div className="mt-6 flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-5 py-4">
            <div className="flex items-center gap-2.5 text-sm text-teal-900">
              <Clock className="h-5 w-5 text-teal-700" />
              <span>Tu reserva temporal exclusiva vence en</span>
            </div>
            <span className="text-2xl font-bold tracking-tight text-teal-900 tabular-nums">
              {formatCountdown(remainingMs)}
            </span>
          </div>
        ) : null}

        {effectiveStatus === 'ACCEPTED' ? (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>Turno confirmado exitosamente. Tu espacio ya quedó reservado.</span>
          </div>
        ) : null}

        {effectiveStatus === 'EXPIRED' || effectiveStatus === 'DECLINED' ? (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <XCircle className="h-5 w-5 shrink-0 text-slate-500" />
            <span>
              {effectiveStatus === 'EXPIRED'
                ? 'El tiempo exclusivo para reclamar este espacio terminó y fue liberado al siguiente candidato.'
                : 'Rechazaste esta oferta; el espacio pasó al siguiente paciente en la lista.'}
            </span>
          </div>
        ) : null}

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Servicio</dt>
            <dd className="mt-1 font-semibold text-slate-900">{offer.service.name}</dd>
            <dd className="mt-1 text-xs text-slate-600 tabular-nums">
              {offer.service.durationMinutes} min ·{' '}
              {formatCurrency(offer.priceCentsSnapshot, offer.currency)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Especialista</dt>
            <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-900">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: offer.specialist.colorHex }}
              />
              {offer.specialist.name}
            </dd>
            {offer.specialist.title ? (
              <dd className="mt-1 text-xs text-slate-600">{offer.specialist.title}</dd>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
            <dt className="text-xs text-slate-500">Fecha y horario ({offer.tenant.timezone})</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 font-semibold capitalize text-slate-900 tabular-nums">
              <CalendarCheck2 className="h-4 w-4 text-teal-700" />
              {formatDateInZone(offer.startsAt, offer.tenant.timezone)} ·{' '}
              {formatTimeInZone(offer.startsAt, offer.tenant.timezone)} –{' '}
              {formatTimeInZone(offer.endsAt, offer.tenant.timezone)}
            </dd>
            <dd className="mt-1 text-xs text-slate-500">
              Paciente: {offer.customer.fullName} ({offer.customer.phone})
            </dd>
          </div>
        </dl>

        {error ? (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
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
                className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
              >
                {loadingAction === 'claim' ? 'Confirmando turno...' : 'Reclamar este turno ahora'}
              </button>
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={handleDecline}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                {loadingAction === 'decline' ? 'Liberando...' : 'Pasar esta oferta'}
              </button>
            </>
          ) : null}

          {effectiveStatus === 'ACCEPTED' ? (
            <Link
              href={`/manage/${offer.appointmentPublicToken}`}
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800"
            >
              Ver detalles de mi cita
            </Link>
          ) : null}

          <Link
            href={`/book/${offer.tenant.slug}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Ir a la agenda pública
          </Link>
        </div>
      </div>
    </main>
  );
}
