'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, KeyRound } from 'lucide-react';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { ApiError } from '@/lib/api-client';
import { loginRequest } from '@/lib/staff-api';

const INPUT_CLASS =
  'mt-1.5 w-full rounded-xl border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3.5 py-2.5 text-sm text-[var(--cf-ink)] placeholder:text-[var(--cf-ink-3)] focus:border-[var(--cf-accent)] focus:outline-none';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [needsSlug, setNeedsSlug] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillDemoCredentials = () => {
    setEmail('owner@clinica-aura.test');
    setPassword('AuraDemo2026!');
    setTenantSlug('');
    setNeedsSlug(false);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await loginRequest({
        email,
        password,
        tenantSlug: tenantSlug.trim() ? tenantSlug.trim().toLowerCase() : undefined,
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setNeedsSlug(true);
        setError(
          'Tu correo pertenece a más de un negocio. Indica el identificador de tu clínica.',
        );
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : 'No fue posible iniciar sesión. Verifica que la API esté activa.',
        );
      }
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
        <div className="flex items-start justify-between gap-4 border-b border-[var(--cf-border)] pb-5">
          <div>
            <BrandMark subtitle="Panel Operativo" />
            <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-[var(--cf-ink)]">
              Acceso del equipo clínico
            </h1>
            <p className="mt-1 text-xs text-[var(--cf-ink-2)]">
              Agenda timeline, consola de recuperación y analíticas
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Correo electrónico
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="owner@clinica-aura.test"
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
            >
              Contraseña
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className={INPUT_CLASS}
            />
          </div>

          {needsSlug ? (
            <div>
              <label
                htmlFor="login-slug"
                className="block font-mono text-[11px] uppercase tracking-wider text-[var(--cf-ink-2)]"
              >
                Identificador del negocio (slug)
              </label>
              <input
                id="login-slug"
                type="text"
                required
                value={tenantSlug}
                onChange={(event) => setTenantSlug(event.target.value)}
                placeholder="clinica-aura"
                className={INPUT_CLASS}
              />
            </div>
          ) : null}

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
            <span>{submitting ? 'Ingresando...' : 'Iniciar sesión'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 space-y-3 border-t border-dashed border-[var(--cf-border-strong)] pt-5">
          <p className="text-center text-xs text-[var(--cf-ink-2)]">
            ¿Nuevo en CupoFlow?{' '}
            <Link href="/register" className="font-semibold text-[var(--cf-accent)] hover:underline">
              Crea la cuenta de tu negocio
            </Link>
          </p>
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface-2)] px-4 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface)]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[var(--cf-accent)]" />
            Rellenar demo Clínica Aura
          </button>
          <p className="text-center font-mono text-[11px] text-[var(--cf-ink-3)]">
            owner@clinica-aura.test · AuraDemo2026!
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between font-mono text-xs text-[var(--cf-ink-2)]">
          <Link href="/" className="hover:text-[var(--cf-ink)]">
            Volver al inicio
          </Link>
          <Link href="/book/clinica-aura" className="text-[var(--cf-accent)] hover:underline">
            Agenda pública
          </Link>
        </div>
      </div>
    </main>
  );
}
