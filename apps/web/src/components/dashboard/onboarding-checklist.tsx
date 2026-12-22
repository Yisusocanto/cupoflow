'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  X,
} from 'lucide-react';
import { getRolePermissions } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { useOnboardingTour } from '@/components/dashboard/onboarding-tour';
import {
  isBookingLinkShared,
  isChecklistDismissed,
  isOnboardingEligible,
  isTourCompleted,
  markBookingLinkShared,
  markChecklistDismissed,
} from '@/lib/onboarding';
import type { StaffService, StaffSpecialist, StaffWorkingHour } from '@/lib/staff-api';

interface OnboardingChecklistProps {
  services: StaffService[];
  specialists: StaffSpecialist[];
  loadingBoard: boolean;
}

export function OnboardingChecklist({
  services,
  specialists,
  loadingBoard,
}: OnboardingChecklistProps) {
  const { user, tenant, request } = useAuth();
  const { startTour } = useOnboardingTour();

  const permissions = getRolePermissions(user?.role);
  const eligible = isOnboardingEligible(
    tenant?.slug,
    permissions.canManageServices && permissions.canManageSpecialists,
  );

  const [dismissed, setDismissed] = useState(true);
  const [linkShared, setLinkShared] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hasWorkingHours, setHasWorkingHours] = useState(false);
  const [checkingHours, setCheckingHours] = useState(false);
  const [autoStartedForTenant, setAutoStartedForTenant] = useState<string | null>(null);

  useEffect(() => {
    if (!tenant || !eligible) {
      setDismissed(true);
      return;
    }
    setDismissed(isChecklistDismissed(tenant.id));
    setLinkShared(isBookingLinkShared(tenant.id));
  }, [eligible, tenant]);

  useEffect(() => {
    if (!eligible || !tenant || dismissed || loadingBoard) {
      return;
    }
    if (specialists.length === 0) {
      setHasWorkingHours(false);
      return;
    }

    let cancelled = false;
    setCheckingHours(true);
    const sample = specialists.slice(0, 5);
    void Promise.all(
      sample.map((spec) =>
        request<StaffWorkingHour[]>(`/specialists/${spec.id}/working-hours`).catch(() => []),
      ),
    )
      .then((results) => {
        if (!cancelled) {
          setHasWorkingHours(results.some((blocks) => blocks.length > 0));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingHours(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [dismissed, eligible, loadingBoard, request, specialists, tenant]);

  useEffect(() => {
    if (!eligible || !tenant || loadingBoard || dismissed) {
      return;
    }
    if (autoStartedForTenant === tenant.id) {
      return;
    }
    if (services.length === 0 && specialists.length === 0 && !isTourCompleted(tenant.id)) {
      setAutoStartedForTenant(tenant.id);
      const timerId = window.setTimeout(() => {
        startTour();
      }, 400);
      return () => window.clearTimeout(timerId);
    }
    return undefined;
  }, [
    autoStartedForTenant,
    dismissed,
    eligible,
    loadingBoard,
    services.length,
    specialists.length,
    startTour,
    tenant,
  ]);

  if (!eligible || !tenant || dismissed || loadingBoard) {
    return null;
  }

  const hasServices = services.length > 0;
  const hasSpecialistAndSchedule = specialists.length > 0 && hasWorkingHours;
  const completedCount =
    (hasServices ? 1 : 0) + (hasSpecialistAndSchedule ? 1 : 0) + (linkShared ? 1 : 0);
  const progressPercent = Math.round((completedCount / 3) * 100);
  const allDone = completedCount === 3;

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/book/${tenant.slug}`
      : `/book/${tenant.slug}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      setLinkShared(true);
      markBookingLinkShared(tenant.id);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      markBookingLinkShared(tenant.id);
      setLinkShared(true);
    }
  };

  const handleOpenLink = () => {
    markBookingLinkShared(tenant.id);
    setLinkShared(true);
  };

  const handleDismiss = () => {
    markChecklistDismissed(tenant.id);
    setDismissed(true);
  };

  if (allDone) {
    return (
      <section
        id="onboarding-checklist"
        className="cf-card flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-[var(--cf-emerald)]/40 bg-[var(--cf-emerald-soft)]/50 p-5"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--cf-emerald)]" />
          <div>
            <p className="font-display text-base font-semibold text-[var(--cf-ink)]">
              Tu negocio está listo para recibir reservas
            </p>
            <p className="mt-0.5 text-xs text-[var(--cf-ink-2)]">
              Ya configuraste tus servicios, tu equipo con horarios y tu enlace público{' '}
              <span className="font-mono text-[var(--cf-ink)]">/book/{tenant.slug}</span>.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-emerald)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--cf-emerald)]" />
                <span>Enlace copiado</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar enlace</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-full bg-[var(--cf-ink)] px-4 py-2 text-xs font-medium text-[var(--cf-surface)] hover:opacity-90"
          >
            Finalizar y ocultar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="onboarding-checklist"
      className="cf-plate space-y-4 rounded-[22px] border border-[var(--cf-accent)]/25 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="cf-kicker">Puesta en marcha</span>
          <h2 className="mt-1 font-display text-lg font-semibold text-[var(--cf-ink)]">
            Activa tu agenda en 3 pasos
          </h2>
          <p className="mt-0.5 text-xs text-[var(--cf-ink-2)]">
            Completa estos básicos para recibir tu primera reserva real desde tu enlace público.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--cf-ink)] tabular-nums">
            {completedCount} de 3 listos
          </span>
          <button
            type="button"
            onClick={startTour}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-accent)]/35 bg-[var(--cf-accent-soft)] px-3 py-1 text-xs font-medium text-[var(--cf-accent)] transition hover:brightness-95"
          >
            <Compass className="h-3.5 w-3.5" />
            <span>Ver guía</span>
          </button>
          <button
            type="button"
            aria-label="Ocultar guía de inicio"
            onClick={handleDismiss}
            className="rounded-full p-1.5 text-[var(--cf-ink-3)] transition hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--cf-surface-2)]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[var(--cf-accent)] to-[var(--cf-emerald)] transition-all duration-300"
          style={{ width: `${Math.max(8, progressPercent)}%` }}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div
          className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
            hasServices
              ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/35'
              : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--cf-ink-3)]">
                Paso 01
              </span>
              {hasServices ? (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[var(--cf-emerald)]">
                  <Check className="h-3 w-3" /> Listo
                </span>
              ) : null}
            </div>
            <p className="text-sm font-semibold text-[var(--cf-ink)]">Crea tu primer servicio</p>
            <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">
              {hasServices
                ? `Tienes ${services.length} servicio${services.length === 1 ? '' : 's'} activo${services.length === 1 ? '' : 's'}.`
                : 'Define duración, preparación interna y precio base en tu catálogo.'}
            </p>
          </div>
          {!hasServices ? (
            <Link
              href="/dashboard/services?new=1"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-accent)] hover:underline"
            >
              <span>Crear servicio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>

        <div
          className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
            hasSpecialistAndSchedule
              ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/35'
              : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--cf-ink-3)]">
                Paso 02
              </span>
              {hasSpecialistAndSchedule ? (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[var(--cf-emerald)]">
                  <Check className="h-3 w-3" /> Listo
                </span>
              ) : null}
            </div>
            <p className="text-sm font-semibold text-[var(--cf-ink)]">
              Especialista y horario
            </p>
            <p className="text-xs leading-relaxed text-[var(--cf-ink-2)]">
              {hasSpecialistAndSchedule
                ? 'Tu equipo ya tiene jornada semanal configurada.'
                : specialists.length === 0
                  ? 'Registra al menos un profesional para habilitar tu agenda.'
                  : checkingHours
                    ? 'Verificando horarios configurados...'
                    : 'Ya tienes especialista; falta configurar su jornada semanal.'}
            </p>
          </div>
          {!hasSpecialistAndSchedule ? (
            <Link
              href={specialists.length === 0 ? '/dashboard/specialists?new=1' : '/dashboard/specialists?tab=hours'}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--cf-accent)] hover:underline"
            >
              <span>{specialists.length === 0 ? 'Agregar especialista' : 'Configurar horario'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>

        <div
          className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
            linkShared
              ? 'border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)]/35'
              : 'border-[var(--cf-border)] bg-[var(--cf-surface-2)]/60'
          }`}
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--cf-ink-3)]">
                Paso 03
              </span>
              {linkShared ? (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[var(--cf-emerald)]">
                  <Check className="h-3 w-3" /> Listo
                </span>
              ) : null}
            </div>
            <p className="text-sm font-semibold text-[var(--cf-ink)]">Comparte tu enlace</p>
            <p className="truncate font-mono text-[11px] text-[var(--cf-ink-2)]">
              /book/{tenant.slug}
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 text-[11px] font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3 w-3 text-[var(--cf-emerald)]" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copiar</span>
                </>
              )}
            </button>
            <Link
              href={`/book/${tenant.slug}`}
              target="_blank"
              rel="noreferrer"
              onClick={handleOpenLink}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--cf-accent)] hover:underline"
            >
              <span>Probar vista</span>
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
