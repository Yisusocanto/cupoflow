'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BellRing,
  BriefcaseMedical,
  CalendarRange,
  ExternalLink,
  LogOut,
  Settings,
  Users,
  UserSquare2,
} from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';
import { BrandMark } from '@/components/ui/brand-mark';
import { ThemeToggle } from '@/components/ui/theme-toggle';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Agenda', icon: CalendarRange },
  { href: '/dashboard/waitlist', label: 'Lista de espera', icon: BellRing },
  { href: '/dashboard/analytics', label: 'Analíticas', icon: BarChart3 },
  { href: '/dashboard/specialists', label: 'Especialistas', icon: UserSquare2 },
  { href: '/dashboard/services', label: 'Servicios', icon: BriefcaseMedical },
  { href: '/dashboard/customers', label: 'Clientes', icon: Users },
  { href: '/dashboard/settings', label: 'Configuración', icon: Settings },
] as const;

export function DashboardShell({ children }: { children: ReactNode }) {
  const { status, user, tenant, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    }
  }, [router, status]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[var(--cf-bg)] text-sm text-[var(--cf-ink-2)]">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--cf-border-strong)] border-t-[var(--cf-accent)]" />
        <span className="font-mono text-xs">Verificando sesión operativa...</span>
      </div>
    );
  }

  if (status === 'unauthenticated' || !user || !tenant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--cf-bg)] font-mono text-xs text-[var(--cf-ink-2)]">
        Redirigiendo al acceso operativo...
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen bg-[var(--cf-bg)] text-[var(--cf-ink)] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="flex flex-col justify-between border-b border-[var(--cf-border)] bg-[var(--cf-surface)] p-5 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="min-w-0 flex-1">
              <BrandMark subtitle="Panel Operativo" />
            </Link>
            <ThemeToggle className="shrink-0" />
          </div>

          <div className="rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3 py-2 font-mono text-[11px] text-[var(--cf-ink-2)]">
            <span className="block truncate font-semibold text-[var(--cf-ink)]">{tenant.name}</span>
            <span className="block truncate text-[10px] text-[var(--cf-ink-3)]">
              {tenant.timezone} · {tenant.currency}
            </span>
          </div>

          <nav aria-label="Navegación del panel" className="flex flex-wrap gap-1.5 lg:flex-col">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[var(--cf-ink)] text-[var(--cf-surface)] shadow-[var(--cf-shadow-rest)]'
                      : 'text-[var(--cf-ink-2)] hover:bg-[var(--cf-surface-2)] hover:text-[var(--cf-ink)]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-3 border-t border-dashed border-[var(--cf-border-strong)] pt-4">
          <Link
            href={`/book/${tenant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-border-strong)]"
          >
            <span>Ver reserva pública</span>
            <ExternalLink className="h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
          </Link>

          <div className="px-1">
            <p className="truncate text-xs font-semibold text-[var(--cf-ink)]">{user.fullName}</p>
            <p className="truncate font-mono text-[11px] text-[var(--cf-ink-3)]">{user.role}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--cf-danger)] transition hover:bg-[var(--cf-danger-soft)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 p-5 sm:p-7 lg:p-9">{children}</div>
    </div>
  );
}
