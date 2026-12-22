'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { ApiError } from '@/lib/api-client';
import { forgotPasswordRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [showSlug, setShowSlug] = useState(false);
  const [tenantSlug, setTenantSlug] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const slug = tenantSlug.trim().toLowerCase();
      const result = await forgotPasswordRequest({
        email,
        ...(slug ? { tenantSlug: slug } : {}),
      });
      setConfirmation(result.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No pudimos procesar tu solicitud. Intenta nuevamente en unos minutos.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[var(--cf-bg)] px-5 py-12 text-[var(--cf-ink)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mx-auto grid max-w-6xl grid-cols-4 px-6 opacity-60"
      >
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid h-full w-px" />
        <div className="cf-guide-grid ml-auto h-full w-px" />
      </div>

      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <ThemeToggle />
      </div>

      <div className="cf-plate relative z-10 w-full max-w-md rounded-[22px] border border-[var(--cf-border)] p-6 sm:p-8">
        <div className="border-b border-[var(--cf-border)] pb-5">
          <BrandMark subtitle="Recuperar acceso" />
          <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Restablece tu contraseña
          </h1>
          <p className="mt-1 text-xs text-[var(--cf-ink-2)]">
            Te enviaremos un enlace temporal de un solo uso a tu correo electrónico registrado.
          </p>
        </div>

        {confirmation ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-xs leading-relaxed text-[var(--cf-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
              <span>{confirmation}</span>
            </div>
            <p className="text-xs text-[var(--cf-ink-2)]">
              Revisa tu bandeja de entrada y la carpeta de spam. Por seguridad, las cuentas del
              entorno demo no permiten restablecer credenciales.
            </p>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-ink)] px-5 py-2.5 text-sm font-medium text-[var(--cf-surface)] transition hover:opacity-90"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Volver a iniciar sesión</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                Correo electrónico
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@negocio.com"
                className={INPUT_CLASS}
              />
            </div>

            {showSlug ? (
              <div>
                <label
                  htmlFor="forgot-slug"
                  className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
                >
                  Identificador del negocio (opcional)
                </label>
                <input
                  id="forgot-slug"
                  type="text"
                  value={tenantSlug}
                  onChange={(event) => setTenantSlug(event.target.value)}
                  placeholder="mi-negocio"
                  className={`${INPUT_CLASS} font-mono text-xs`}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowSlug(true)}
                className="font-mono text-[11px] text-[var(--cf-ink-3)] hover:text-[var(--cf-accent)]"
              >
                ¿Tu correo pertenece a un negocio específico? Indicar slug
              </button>
            )}

            {error ? (
              <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-dashed border-[var(--cf-border-strong)] pt-5 font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/login" className="inline-flex items-center gap-1 hover:text-[var(--cf-ink)]">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Volver al login</span>
          </Link>
          <Link href="/" className="hover:text-[var(--cf-ink)]">
            Inicio
          </Link>
        </div>
      </div>
    </main>
  );
}
