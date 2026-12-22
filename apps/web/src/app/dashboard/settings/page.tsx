'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink } from 'lucide-react';
import {
  getRolePermissions,
  tenantSettingsResponseSchema,
  type TenantSettingsResponse,
} from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { ReadOnlyRoleBanner } from '@/components/dashboard/read-only-role-banner';
import { CfSelect } from '@/components/ui/cf-select';
import { SplitPanelSkeleton } from '@/components/ui/skeletons';
import { ApiError } from '@/lib/api-client';
import { markBookingLinkShared } from '@/lib/onboarding';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] focus:border-[var(--cf-accent)] focus:outline-none disabled:opacity-60';

const INDUSTRIES = [
  { value: 'clinic', label: 'Clínica dental o estética' },
  { value: 'barbershop', label: 'Barbería o salón' },
  { value: 'physio', label: 'Fisioterapia o consultorio' },
  { value: 'wellness', label: 'Estudio de bienestar' },
  { value: 'other', label: 'Otro negocio por citas' },
] as const;

const TIMEZONES = [
  'America/Caracas',
  'America/Bogota',
  'America/Mexico_City',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/New_York',
  'Europe/Madrid',
] as const;

export default function DashboardSettingsPage() {
  const { user, tenant, request, refreshSession } = useAuth();
  const { canManageSettings: canEdit } = getRolePermissions(user?.role);

  const [settings, setSettings] = useState<TenantSettingsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('clinic');
  const [timezone, setTimezone] = useState('America/Caracas');
  const [currency, setCurrency] = useState('USD');
  const [slotGranularityMinutes, setSlotGranularityMinutes] = useState(15);
  const [waitlistOfferTtlMinutes, setWaitlistOfferTtlMinutes] = useState(15);
  const [lateCancelHours, setLateCancelHours] = useState(6);
  const [minReliabilityScore, setMinReliabilityScore] = useState(60);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const raw = await request<unknown>('/tenant/settings');
      const parsed = tenantSettingsResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new ApiError(502, 'Formato inesperado al consultar configuración.');
      }
      const data = parsed.data;
      setSettings(data);
      setName(data.name);
      setIndustry(data.industry);
      setTimezone(data.timezone);
      setCurrency(data.currency);
      setSlotGranularityMinutes(data.slotGranularityMinutes);
      setWaitlistOfferTtlMinutes(data.waitlistOfferTtlMinutes);
      setLateCancelHours(data.lateCancelHours);
      setMinReliabilityScore(data.minReliabilityScore);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos cargar la configuración.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canEdit) {
      return;
    }
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const raw = await request<unknown>('/tenant/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          industry,
          timezone,
          currency,
          slotGranularityMinutes,
          waitlistOfferTtlMinutes,
          lateCancelHours,
          minReliabilityScore,
        }),
      });
      const parsed = tenantSettingsResponseSchema.safeParse(raw);
      if (parsed.success) {
        setSettings(parsed.data);
      }
      await refreshSession();
      setFeedback('Configuración del negocio guardada correctamente.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No pudimos guardar la configuración.');
    } finally {
      setSaving(false);
    }
  };

  const publicBookingUrl = settings
    ? typeof window !== 'undefined'
      ? `${window.location.origin}/book/${settings.slug}`
      : `/book/${settings.slug}`
    : '';

  const copyBookingUrl = async () => {
    if (!publicBookingUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(publicBookingUrl);
      if (tenant) {
        markBookingLinkShared(tenant.id);
      }
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setError('No pudimos copiar el enlace público.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="cf-kicker">Preferencias del negocio</span>
        <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[var(--cf-ink)]">
          Configuración de agenda y recuperación
        </h1>
        <p className="mt-0.5 text-sm text-[var(--cf-ink-2)]">
          Ajusta el enlace público de reservas, tiempos de oferta y políticas anti-ausencias
        </p>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-4 text-sm text-[var(--cf-danger)]">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-sm text-[var(--cf-emerald)]">
          {feedback}
        </div>
      ) : null}

      {loading ? (
        <SplitPanelSkeleton />
      ) : settings ? (
        <div className="space-y-6">
          <section className="cf-card flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[var(--cf-border)] p-6">
            <div>
              <span className="cf-kicker">Enlace directo para tus clientes</span>
              <p className="mt-1.5 font-mono text-sm font-medium text-[var(--cf-ink)]">
                {publicBookingUrl}
              </p>
              <p className="mt-0.5 text-xs text-[var(--cf-ink-2)]">
                Compártelo en tu biografía de Instagram o mensajes automáticos de WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyBookingUrl()}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] hover:border-[var(--cf-accent)]"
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
              <Link
                href={`/book/${settings.slug}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => {
                  if (tenant) {
                    markBookingLinkShared(tenant.id);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--cf-ink)] px-4 py-2 text-xs font-medium text-[var(--cf-surface)] hover:opacity-90"
              >
                <span>Abrir página</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>

          {!canEdit ? (
            <ReadOnlyRoleBanner message="Modo consulta: solo el propietario o un administrador puede modificar estas reglas globales." />
          ) : null}

          <form
            onSubmit={handleSave}
            className="cf-plate space-y-8 rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8"
          >
            <div>
              <span className="cf-kicker">Identidad del negocio</span>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="set-name"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Nombre comercial
                  </label>
                  <input
                    id="set-name"
                    type="text"
                    required
                    minLength={2}
                    disabled={!canEdit}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-industry"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Rubro
                  </label>
                  <CfSelect
                    id="set-industry"
                    ariaLabel="Rubro del negocio"
                    disabled={!canEdit}
                    value={industry}
                    onChange={setIndustry}
                    options={INDUSTRIES.map((item) => ({
                      value: item.value,
                      label: item.label,
                    }))}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-tz"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Zona horaria
                  </label>
                  <CfSelect
                    id="set-tz"
                    ariaLabel="Zona horaria"
                    searchable
                    monospace
                    searchPlaceholder="Buscar zona horaria..."
                    disabled={!canEdit}
                    value={timezone}
                    onChange={setTimezone}
                    options={TIMEZONES.map((tz) => ({
                      value: tz,
                      label: tz,
                    }))}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-currency"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Moneda (código ISO)
                  </label>
                  <input
                    id="set-currency"
                    type="text"
                    required
                    minLength={3}
                    maxLength={3}
                    disabled={!canEdit}
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value.toUpperCase())}
                    className={`${INPUT_CLASS} font-mono uppercase`}
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-dashed border-[var(--cf-border-strong)] pt-6">
              <span className="cf-kicker">Reglas de agenda y lista de espera</span>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="set-granularity"
                    className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Intervalo de turnos
                  </label>
                  <CfSelect
                    id="set-granularity"
                    ariaLabel="Intervalo de turnos"
                    monospace
                    disabled={!canEdit}
                    value={String(slotGranularityMinutes)}
                    onChange={(nextValue) => setSlotGranularityMinutes(Number(nextValue))}
                    options={[
                      { value: '10', label: 'Cada 10 min' },
                      { value: '15', label: 'Cada 15 min' },
                      { value: '30', label: 'Cada 30 min' },
                    ]}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-ttl"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Tiempo para reclamar (min)
                  </label>
                  <input
                    id="set-ttl"
                    type="number"
                    min={5}
                    max={60}
                    disabled={!canEdit}
                    value={waitlistOfferTtlMinutes}
                    onChange={(event) => setWaitlistOfferTtlMinutes(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-late"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Cancelación tardía (horas)
                  </label>
                  <input
                    id="set-late"
                    type="number"
                    min={1}
                    max={72}
                    disabled={!canEdit}
                    value={lateCancelHours}
                    onChange={(event) => setLateCancelHours(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
                <div>
                  <label
                    htmlFor="set-score"
                    className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                  >
                    Score mínimo sin abono
                  </label>
                  <input
                    id="set-score"
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canEdit}
                    value={minReliabilityScore}
                    onChange={(event) => setMinReliabilityScore(Number(event.target.value))}
                    className={`${INPUT_CLASS} font-mono tabular-nums`}
                  />
                </div>
              </div>
            </div>

            {canEdit ? (
              <div className="flex justify-end border-t border-[var(--cf-border)] pt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-[var(--cf-accent)] px-6 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
                >
                  {saving ? 'Guardando...' : 'Guardar configuración'}
                </button>
              </div>
            ) : null}
          </form>
        </div>
      ) : null}
    </div>
  );
}
