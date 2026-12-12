'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarCheck2, Clock, MapPin } from 'lucide-react';
import type { PublicAppointmentView } from '@cupoflow/shared';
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
    <main className="mx-auto max-w-2xl px-6 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {appointment.tenant.name}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">Detalle de tu cita</h1>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Servicio</dt>
            <dd className="mt-1 font-semibold text-slate-900">{appointment.service.name}</dd>
            <dd className="mt-1 flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
              <Clock className="h-3.5 w-3.5" />
              {appointment.service.durationMinutes} min ·{' '}
              {formatCurrency(appointment.priceCentsSnapshot, appointment.currency)}
            </dd>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <dt className="text-xs text-slate-500">Especialista</dt>
            <dd className="mt-1 flex items-center gap-2 font-semibold text-slate-900">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: appointment.specialist.colorHex }}
              />
              {appointment.specialist.name}
            </dd>
            {appointment.specialist.title ? (
              <dd className="mt-1 text-xs text-slate-600">{appointment.specialist.title}</dd>
            ) : null}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:col-span-2">
            <dt className="text-xs text-slate-500">Fecha y hora ({appointment.tenant.timezone})</dt>
            <dd className="mt-1 flex flex-wrap items-center gap-2 font-semibold capitalize text-slate-900 tabular-nums">
              <CalendarCheck2 className="h-4 w-4 text-teal-700" />
              {formatDateInZone(appointment.startsAt, appointment.tenant.timezone)} ·{' '}
              {formatTimeInZone(appointment.startsAt, appointment.tenant.timezone)} –{' '}
              {formatTimeInZone(appointment.endsAt, appointment.tenant.timezone)}
            </dd>
            <dd className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" />
              Paciente: {appointment.customer.fullName} ({appointment.customer.phone})
            </dd>
          </div>
        </dl>

        {appointment.customer.requiresDepositWarning ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Tu historial registra cancelaciones tardías o inasistencias recientes (score{' '}
              <strong className="tabular-nums">{appointment.customer.reliabilityScore}/100</strong>
              ). Confirma tu asistencia para evitar que la clínica libere el espacio.
            </span>
          </div>
        ) : null}

        {actionError ? (
          <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
            {actionError}
          </div>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          {canConfirm ? (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={handleConfirm}
              className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {loadingAction === 'confirm' ? 'Confirmando...' : 'Confirmar asistencia'}
            </button>
          ) : null}

          {canCancel && !confirmingCancel ? (
            <button
              type="button"
              disabled={loadingAction !== null}
              onClick={() => setConfirmingCancel(true)}
              className="inline-flex items-center justify-center rounded-lg border border-rose-300 bg-white px-5 py-2.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50"
            >
              Cancelar cita
            </button>
          ) : null}

          <Link
            href={`/book/${appointment.tenant.slug}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Agendar otra cita
          </Link>
        </div>

        {confirmingCancel ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-medium text-rose-900">
              ¿Confirmas que deseas cancelar este turno?
            </p>
            {isInsideLateWindow ? (
              <p className="mt-1 text-xs text-rose-800">
                Faltan menos de {appointment.tenant.lateCancelHours} horas para la cita; esta
                cancelación se registrará como tardía (-15 pts en tu puntaje de confiabilidad).
              </p>
            ) : (
              <p className="mt-1 text-xs text-rose-800">
                El espacio quedará disponible inmediatamente para pacientes en lista de espera.
              </p>
            )}
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                disabled={loadingAction !== null}
                onClick={handleCancel}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-medium text-white transition hover:bg-rose-800 disabled:opacity-60"
              >
                {loadingAction === 'cancel' ? 'Cancelando...' : 'Sí, cancelar cita'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingCancel(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Mantener cita
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
