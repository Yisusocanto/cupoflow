'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BellRing,
  BriefcaseMedical,
  CalendarClock,
  CalendarRange,
  ExternalLink,
  LogOut,
  Users,
  UserSquare2,
} from 'lucide-react';
import { useAuth } from '@/components/auth/auth-provider';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Agenda', icon: CalendarRange },
  { href: '/dashboard/waitlist', label: 'Lista de espera', icon: BellRing },
  { href: '/dashboard/specialists', label: 'Especialistas', icon: UserSquare2 },
  { href: '/dashboard/services', label: 'Servicios', icon: BriefcaseMedical },
  { href: '/dashboard/customers', label: 'Clientes', icon: Users },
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
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Verificando sesión...
      </div>
    );
  }

  if (status === 'unauthenticated' || !user || !tenant) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Redirigiendo al acceso operativo...
      </div>
    );
  }

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="flex flex-col justify-between border-b border-slate-200 bg-white p-5 lg:min-h-screen lg:border-r lg:border-b-0">
        <div className="space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
              <CalendarClock className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{tenant.name}</p>
              <p className="truncate text-xs text-slate-500">{tenant.timezone}</p>
            </div>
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
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
          <Link
            href={`/book/${tenant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            <span>Ver reserva pública</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
          </Link>

          <div className="px-1">
            <p className="truncate text-xs font-medium text-slate-900">{user.fullName}</p>
            <p className="truncate text-xs text-slate-500">{user.role}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="min-w-0 p-6 lg:p-8">{children}</div>
    </div>
  );
}
