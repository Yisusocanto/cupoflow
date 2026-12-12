'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarClock, KeyRound } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import { loginRequest } from '@/lib/staff-api';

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
        setError('Tu correo pertenece a más de un negocio. Indica el identificador de tu clínica.');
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
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-700 text-white">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">Panel operativo CupoFlow</h1>
            <p className="text-xs text-slate-500">Acceso para especialistas y recepción</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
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
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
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
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>

          {needsSlug ? (
            <div>
              <label htmlFor="login-slug" className="block text-xs font-medium text-slate-700">
                Identificador del negocio (slug)
              </label>
              <input
                id="login-slug"
                type="text"
                required
                value={tenantSlug}
                onChange={(event) => setTenantSlug(event.target.value)}
                placeholder="clinica-aura"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            {submitting ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <KeyRound className="h-3.5 w-3.5 text-teal-700" />
            Rellenar demo Clínica Aura
          </button>
          <p className="mt-2.5 text-center text-xs text-slate-500">
            Cuenta demo: <span className="font-mono">owner@clinica-aura.test</span> ·{' '}
            <span className="font-mono">AuraDemo2026!</span>
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-800">
            Volver al inicio
          </Link>
          <Link href="/book/clinica-aura" className="text-teal-700 hover:text-teal-800">
            Ir a agenda pública
          </Link>
        </div>
      </div>
    </main>
  );
}
