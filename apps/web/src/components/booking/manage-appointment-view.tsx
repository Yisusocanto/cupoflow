'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarCheck2, Clock, MapPin, Send } from 'lucide-react';
import type { PublicAppointmentView } from '@cupoflow/shared';
import { PublicHeader } from '@/components/ui/public-header';
import { PoweredByFooter } from '@/components/booking/powered-by-footer';
import {
  ApiError,
  cancelPublicAppointment,
  confirmPublicAppointment,
} from '@/lib/api-client';
import {
  APPOINTMENT_STATUS_META,
  formatCurrency,
  formatDateInZone,
  formatTimeInZone,
} from '@/lib/format';

export function ManageAppointmentView({
  initialAppointment,
}: {
  initialAppointment: PublicAppointmentView;
}) {
  const [appointment, setAppointment] = useState<PublicAppointmentView>(initialAppointment);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [loadingAction, setLoadingAction] = useState<'confirm' | 'cancel' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const statusMeta = APPOINTMENT_STATUS_META[appointment.status];
  const canConfirm = appointment.status === 'PENDING';
  const canCancel = appointment.status === 'PENDING' || appointment.status === 'CONFIRMED';

  const hoursUntilStart =
    (new Date(appointment.startsAt).getTime() - Date.now()) / 3_600_000;
  const isInsideLateWindow =
    hoursUntilStart > 0 && hoursUntilStart < appointment.tenant.lateCancelHours;

  const handleConfirm = async () => {
    setLoadingAction('confirm');
    setActionError(null);
    try {
      const updated = await confirmPublicAppointment(appointment.publicToken);
      setAppointment(updated);
    } catch (error) {
      setActionError(
        error instanceof ApiError ? error.message : 'No pudimos confirmar tu cita.',
      );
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
      setActionError(
        error instanceof ApiError ? error.message : 'No pudimos cancelar tu cita.',
      );
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)]">
      <PublicHeader
        businessName={appointment.tenant.name}
        actionHref={`/book/${appointment.tenant.slug}`}
        actionLabel="Agendar otra cita"
      />

      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <div className="cf-plate rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-6">
            <div>
              <span className="cf-kicker">{appointment.tenant.name}</span>
              <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
                Detalle de tu cita
              </h1>
            </div>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-medium ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <dl className="mt-6 grid gap-3.5 text-sm sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Servicio
              </dt>
              <dd className="mt-1 font-semibold text-[var(--cf-ink)]">
                {appointment.service.name}
              </dd>
              <dd className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[var(--cf-ink-2)] tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {appointment.service.durationMinutes} min ·{' '}
                {formatCurrency(appointment.priceCentsSnapshot, appointment.currency)}
              </dd>
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Especialista
              </dt>
              <dd className="mt-1 flex items-center gap-2 font-semibold text-[var(--cf-ink)]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: appointment.specialist.colorHex }}
                />
                {appointment.specialist.name}
              </dd>
              {appointment.specialist.title ? (
                <dd className="mt-1 text-xs text-[var(--cf-ink-2)]">
                  {appointment.specialist.title}
                </dd>
              ) : null}
            </div>

            <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] p-4 sm:col-span-2">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-3)]">
                Fecha y hora ({appointment.tenant.timezone})
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2 font-semibold capitalize text-[var(--cf-ink)] tabular-nums">
                <CalendarCheck2 className="h-4 w-4 text-[var(--cf-accent)]" />
                {formatDateInZone(appointment.startsAt, appointment.tenant.timezone)} ·{' '}
                {formatTimeInZone(appointment.startsAt, appointment.tenant.timezone)} –{' '}
                {formatTimeInZone(appointment.endsAt, appointment.tenant.timezone)}
              </dd>
              <dd className="mt-1.5 flex items-center gap-1.5 font-mono text-xs text-[var(--cf-ink-2)]">
                <MapPin className="h-3.5 w-3.5" />
                Cliente: {appointment.customer.fullName} ({appointment.customer.phone})
              </dd>
            </div>
          </dl>

          {appointment.customer.requiresDepositWarning ? (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--cf-solar)]/35 bg-[var(--cf-solar-soft)] p-4 text-sm text-[var(--cf-ink)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-solar)]" />
              <span>
                Tu historial registra cancelaciones tardías o inasistencias recientes (score{' '}
                <strong className="font-mono tabular-nums">
                  {appointment.customer.reliabilityScore}/100
                </strong>
                ). Confirma tu asistencia para evitar que el negocio libere el espacio.
              </span>
            </div>
          ) : null}

          {actionError ? (
            <div className="mt-5 rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-sm text-[var(--cf-danger)]">
              {actionError}
            </div>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {canConfirm ? (
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={handleConfirm}
                className="inline-flex items-center justify-center rounded-full bg-[var(--cf-emerald)] px-5 py-2.5 text-sm font-medium text-white shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
              >
                {loadingAction === 'confirm' ? 'Confirmando...' : 'Confirmar asistencia'}
              </button>
            ) : null}

            {canCancel && !confirmingCancel ? (
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={() => setConfirmingCancel(true)}
                className="inline-flex items-center justify-center rounded-full border border-[var(--cf-danger)]/40 bg-[var(--cf-danger-soft)] px-5 py-2.5 text-sm font-medium text-[var(--cf-danger)] transition hover:brightness-95"
              >
                Cancelar cita
              </button>
            ) : null}

            {appointment.telegramConnectUrl && (canConfirm || canCancel) ? (
              <a
                href={appointment.telegramConnectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--cf-accent)]/40 bg-[var(--cf-accent-soft)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent)] transition hover:brightness-95"
              >
                <Send className="h-4 w-4" />
                <span>Activar avisos por Telegram</span>
              </a>
            ) : null}

            <Link
              href={`/book/${appointment.tenant.slug}`}
              className="inline-flex items-center justify-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-5 py-2.5 text-sm font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
            >
              Agendar otra cita
            </Link>
          </div>

          {confirmingCancel ? (
            <div className="mt-5 rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4">
              <p className="text-sm font-semibold text-[var(--cf-ink)]">
                ¿Confirmas que deseas cancelar este turno?
              </p>
              {isInsideLateWindow ? (
                <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                  Faltan menos de {appointment.tenant.lateCancelHours} horas para la cita; esta
                  cancelación se registrará como tardía (-15 pts en tu puntaje de confiabilidad).
                </p>
              ) : (
                <p className="mt-1 text-xs leading-relaxed text-[var(--cf-ink-2)]">
                  El espacio quedará disponible inmediatamente para clientes en lista de espera.
                </p>
              )}
              <div className="mt-3.5 flex gap-3">
                <button
                  type="button"
                  disabled={loadingAction !== null}
                  onClick={handleCancel}
                  className="rounded-full bg-[var(--cf-danger)] px-4 py-2 text-xs font-medium text-white transition hover:brightness-110 disabled:opacity-60"
                >
                  {loadingAction === 'cancel' ? 'Cancelando...' : 'Sí, cancelar cita'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingCancel(false)}
                  className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)]"
                >
                  Mantener cita
                </button>
              </div>
            </div>
          ) : null}
        </div>
        <PoweredByFooter source="manage_appointment" tenantSlug={appointment.tenant.slug} />
      </main>
    </div>
  );
}
