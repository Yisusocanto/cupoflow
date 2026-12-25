'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Send,
  UserRound,
  XCircle,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { AppLocale, PublicAppointmentView } from '@cupoflow/shared';
import { PoweredByFooter } from '@/components/booking/powered-by-footer';
import { PublicHeader } from '@/components/ui/public-header';
import { Link } from '@/i18n/navigation';
import {
  ApiError,
  cancelPublicAppointment,
  confirmPublicAppointment,
} from '@/lib/api-client';
import {
  APPOINTMENT_STATUS_BADGE,
  formatCurrency,
  formatDateInZone,
  formatTimeInZone,
} from '@/lib/format';

export function ManageAppointmentView({
  initialAppointment,
}: {
  initialAppointment: PublicAppointmentView;
}) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations('booking.manage');
  const tHeader = useTranslations('booking.header');
  const tStatus = useTranslations('common.statuses');

  const [appointment, setAppointment] = useState<PublicAppointmentView>(initialAppointment);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [loadingAction, setLoadingAction] = useState<'confirm' | 'cancel' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs] = useState<number>(() => Date.now());

  const canConfirm = appointment.status === 'PENDING';
  const canCancel = appointment.status === 'PENDING' || appointment.status === 'CONFIRMED';

  const hoursUntilStart = (new Date(appointment.startsAt).getTime() - nowMs) / 3_600_000;
  const isInsideLateWindow =
    hoursUntilStart > 0 && hoursUntilStart < appointment.tenant.lateCancelHours;

  const handleConfirm = async () => {
    setLoadingAction('confirm');
    setActionError(null);
    try {
      const updated = await confirmPublicAppointment(appointment.publicToken);
      setAppointment(updated);
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : t('confirmErrorFallback'));
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCancel = async () => {
    setLoadingAction('cancel');
    setActionError(null);
    try {
      const updated = await cancelPublicAppointment(appointment.publicToken);
      setAppointment(updated);
      setConfirmingCancel(false);
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : t('cancelErrorFallback'));
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader
        businessName={appointment.tenant.name}
        bookingSlug={appointment.tenant.slug}
        actionLabel={tHeader('newBooking')}
      />

      <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="cf-plate rounded-[24px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-5">
            <div>
              <span className="cf-kicker">{t('kicker')}</span>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                {appointment.service.name}
              </h1>
            </div>
            <span
              className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wide ${APPOINTMENT_STATUS_BADGE[appointment.status]}`}
            >
              {tStatus(appointment.status)}
            </span>
          </div>

          {appointment.status === 'CONFIRMED' ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-3.5 text-xs text-[var(--cf-emerald)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('confirmedNotice')}</span>
            </div>
          ) : null}

          {appointment.status === 'CANCELLED' ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3.5 text-xs text-[var(--cf-danger)]">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('cancelledNotice')}</span>
            </div>
          ) : null}

          {canCancel && isInsideLateWindow ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-3.5 text-xs text-[var(--cf-solar)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('lateWindowWarning', { hours: appointment.tenant.lateCancelHours })}</span>
            </div>
          ) : null}

          {appointment.customer.requiresDepositWarning ? (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-3.5 text-xs text-[var(--cf-solar)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t('depositWarning')}</span>
            </div>
          ) : null}

          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                <Calendar className="h-3.5 w-3.5" />
                <span>{t('dateLabel')}</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold capitalize text-[var(--cf-ink)]">
                {formatDateInZone(appointment.startsAt, appointment.tenant.timezone, locale)}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                <Clock className="h-3.5 w-3.5" />
                <span>{t('timeLabel')}</span>
              </dt>
              <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[var(--cf-ink)]">
                {formatTimeInZone(appointment.startsAt, appointment.tenant.timezone, locale)} –{' '}
                {formatTimeInZone(appointment.endsAt, appointment.tenant.timezone, locale)}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                <UserRound className="h-3.5 w-3.5" />
                <span>{t('specialistLabel')}</span>
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-[var(--cf-ink)]">
                {appointment.specialist.name}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('priceLabel')}
              </dt>
              <dd className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[var(--cf-ink)]">
                {formatCurrency(appointment.priceCentsSnapshot, appointment.currency, locale)} ·{' '}
                {appointment.service.durationMinutes} min
              </dd>
            </div>
          </dl>

          {appointment.notes ? (
            <div className="mt-4 rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 text-xs">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                {t('notesLabel')}
              </p>
              <p className="mt-1 text-[var(--cf-ink)]">{appointment.notes}</p>
            </div>
          ) : null}

          {actionError ? (
            <div className="mt-5 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
              {actionError}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap gap-3">
            {canConfirm ? (
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={() => void handleConfirm()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[var(--cf-emerald)] px-5 py-2.5 text-sm font-medium text-white shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{loadingAction === 'confirm' ? t('confirming') : t('confirmButton')}</span>
              </button>
            ) : null}

            {canCancel && !confirmingCancel ? (
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={() => setConfirmingCancel(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-danger)] hover:text-[var(--cf-danger)] disabled:opacity-60"
              >
                <span>{t('cancelButton')}</span>
              </button>
            ) : null}
          </div>

          {confirmingCancel ? (
            <div className="mt-4 space-y-3 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4">
              <p className="text-xs font-medium text-[var(--cf-danger)]">
                {t('cancelConfirmPrompt')}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => void handleCancel()}
                  className="inline-flex items-center rounded-full bg-[var(--cf-danger)] px-4 py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                >
                  {loadingAction === 'cancel' ? t('cancelling') : t('cancelConfirmYes')}
                </button>
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={() => setConfirmingCancel(false)}
                  className="inline-flex items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
                >
                  {t('cancelConfirmNo')}
                </button>
              </div>
            </div>
          ) : null}

          {appointment.telegramConnectUrl && canCancel ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--cf-accent)]/30 bg-[var(--cf-accent-soft)] p-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--cf-ink)]">
                <Send className="h-4 w-4 text-[var(--cf-accent)]" />
                <span>{t('telegramTitle')}</span>
              </div>
              <a
                href={appointment.telegramConnectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-accent)] px-4 py-2 text-xs font-semibold text-[var(--cf-accent-ink)] transition hover:brightness-110"
              >
                {t('telegramCta')}
              </a>
            </div>
          ) : null}

          <div className="mt-6 border-t border-[var(--cf-border)] pt-5 text-center">
            <Link
              href={{ pathname: '/book/[slug]', params: { slug: appointment.tenant.slug } }}
              className="font-mono text-xs text-[var(--cf-accent)] hover:underline"
            >
              {t('bookNew')}
            </Link>
          </div>
        </div>

        <PoweredByFooter source="manage_appointment" tenantSlug={appointment.tenant.slug} />
      </main>
    </div>
  );
}
