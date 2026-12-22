'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { ApiError } from '@/lib/api-client';
import { resetPasswordRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function ResetPasswordPage() {
  const params = useParams<{ token: string }>();
  const token = typeof params.token === 'string' ? params.token : '';

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await resetPasswordRequest({ token, password });
      setSuccessMessage(result.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'El enlace de recuperación no es válido o ha expirado.',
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
          <BrandMark subtitle="Nueva contraseña" />
          <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--cf-ink)]">
            Crea una nueva contraseña
          </h1>
          <p className="mt-1 text-xs text-[var(--cf-ink-2)]">
            Al guardar se cerrarán todas las sesiones activas previas por seguridad.
          </p>
        </div>

        {successMessage ? (
          <div className="mt-6 space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--cf-emerald)]/35 bg-[var(--cf-emerald-soft)] p-4 text-xs leading-relaxed text-[var(--cf-ink)]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--cf-emerald)]" />
              <span>{successMessage}</span>
            </div>
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110"
            >
              <span>Iniciar sesión ahora</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-password"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                Nueva contraseña (mín. 8)
              </label>
              <input
                id="reset-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="reset-password-confirm"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                Confirmar contraseña
              </label>
              <input
                id="reset-password-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="••••••••"
                className={INPUT_CLASS}
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-[var(--cf-danger)]/35 bg-[var(--cf-danger-soft)] p-3 text-xs text-[var(--cf-danger)]">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting || !token}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--cf-accent)] px-5 py-2.5 text-sm font-medium text-[var(--cf-accent-ink)] shadow-[var(--cf-shadow-rest)] transition hover:brightness-110 disabled:opacity-60"
            >
              <span>{submitting ? 'Actualizando...' : 'Guardar nueva contraseña'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-dashed border-[var(--cf-border-strong)] pt-5 font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/login" className="hover:text-[var(--cf-ink)]">
            Volver al login
          </Link>
          <Link href="/forgot-password" className="text-[var(--cf-accent)] hover:underline">
            Solicitar otro enlace
          </Link>
        </div>
      </div>
    </main>
  );
}
