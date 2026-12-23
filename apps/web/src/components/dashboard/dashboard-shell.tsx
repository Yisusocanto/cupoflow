'use client';

import { useEffect, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  BellRing,
  BriefcaseMedical,
  CalendarRange,
  Clock,
  Compass,
  ExternalLink,
  LogOut,
  Settings,
  UserCog,
  Users,
  UserSquare2,
} from 'lucide-react';
import { formatRoleLabel, getRolePermissions } from '@cupoflow/shared';
import { useAuth } from '@/components/auth/auth-provider';
import {
  OnboardingTourProvider,
  useOnboardingTour,
  type TourTargetKey,
} from '@/components/dashboard/onboarding-tour';
import { BrandMark } from '@/components/ui/brand-mark';
import { PwaInstallButton } from '@/components/pwa/pwa-client';
import { DashboardPageSkeleton } from '@/components/ui/skeletons';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import {
  DEMO_TENANT_SLUG,
  isOnboardingEligible,
  markBookingLinkShared,
} from '@/lib/onboarding';

type AnchorCSSProperties = CSSProperties & {
  anchorName?: string;
};

interface NavItemConfig {
  href: string;
  label: string;
  icon: typeof CalendarRange;
  adminOnly: boolean;
  tourTarget?: TourTargetKey;
  anchorIdent?: string;
}

const NAV_ITEMS: readonly NavItemConfig[] = [
  {
    href: '/dashboard',
    label: 'Agenda',
    icon: CalendarRange,
    adminOnly: false,
    tourTarget: 'agenda',
    anchorIdent: '--cf-tour-agenda',
  },
  {
    href: '/dashboard/waitlist',
    label: 'Lista de espera',
    icon: BellRing,
    adminOnly: false,
    tourTarget: 'waitlist',
    anchorIdent: '--cf-tour-waitlist',
  },
  { href: '/dashboard/analytics', label: 'Analíticas', icon: BarChart3, adminOnly: false },
  {
    href: '/dashboard/specialists',
    label: 'Especialistas',
    icon: UserSquare2,
    adminOnly: false,
    tourTarget: 'specialists',
    anchorIdent: '--cf-tour-specialists',
  },
  {
    href: '/dashboard/services',
    label: 'Servicios',
    icon: BriefcaseMedical,
    adminOnly: false,
    tourTarget: 'services',
    anchorIdent: '--cf-tour-services',
  },
  { href: '/dashboard/customers', label: 'Clientes', icon: Users, adminOnly: false },
  { href: '/dashboard/team', label: 'Equipo', icon: UserCog, adminOnly: true },
  { href: '/dashboard/settings', label: 'Configuración', icon: Settings, adminOnly: false },
];

const SPECIALIST_NAV_ITEMS = [
  { href: '/dashboard', label: 'Mi agenda', icon: CalendarRange },
  { href: '/dashboard/analytics', label: 'Mis estadísticas', icon: BarChart3 },
  { href: '/dashboard/my-schedule', label: 'Mi horario', icon: Clock },
] as const;

const SPECIALIST_ALLOWED_PATHS = new Set<string>([
  '/dashboard',
  '/dashboard/analytics',
  '/dashboard/my-schedule',
]);

function TourReplayButton() {
  const { startTour } = useOnboardingTour();

  return (
    <button
      type="button"
      onClick={startTour}
      className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[var(--cf-accent)] transition hover:bg-[var(--cf-accent-soft)]"
    >
      <Compass className="h-3.5 w-3.5" />
      <span>Guía rápida</span>
    </button>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const { status, user, tenant, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/login');
    } else if (
      status === 'authenticated' &&
      user?.role === 'SPECIALIST' &&
      !SPECIALIST_ALLOWED_PATHS.has(pathname)
    ) {
      router.replace('/dashboard');
    }
  }, [pathname, router, status, user?.role]);

  if (status === 'loading' || status === 'unauthenticated' || !user || !tenant) {
    return <DashboardPageSkeleton />;
  }

  const permissions = getRolePermissions(user.role);
  const isSpecialist = permissions.isSpecialistOnly;
  const tourEligible = isOnboardingEligible(
    tenant.slug,
    permissions.canManageServices && permissions.canManageSpecialists,
  );
  const visibleNavItems: readonly NavItemConfig[] = isSpecialist
    ? SPECIALIST_NAV_ITEMS.map((item) => ({ ...item, adminOnly: false }))
    : NAV_ITEMS.filter((item) => !item.adminOnly || permissions.canManageTeam);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const isDemoTenant = tenant.slug === DEMO_TENANT_SLUG;
  const roleLabel = formatRoleLabel(user.role);
  const publicLinkAnchorStyle: AnchorCSSProperties = {
    anchorName: '--cf-tour-public-link',
  };

  return (
    <OnboardingTourProvider tenantId={tenant.id} eligible={tourEligible}>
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
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                const anchorStyle: AnchorCSSProperties | undefined =
                  !isSpecialist && item.anchorIdent
                    ? { anchorName: item.anchorIdent }
                    : undefined;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-tour-target={!isSpecialist ? item.tourTarget : undefined}
                    style={anchorStyle}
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
            {!isSpecialist ? (
              <Link
                href={`/book/${tenant.slug}`}
                target="_blank"
                rel="noreferrer"
                data-tour-target="public-link"
                style={publicLinkAnchorStyle}
                onClick={() => markBookingLinkShared(tenant.id)}
                className="flex items-center justify-between rounded-xl border border-[var(--cf-border)] bg-[var(--cf-surface-2)] px-3.5 py-2 text-xs font-medium text-[var(--cf-ink)] transition hover:border-[var(--cf-border-strong)]"
              >
                <span>Ver reserva pública</span>
                <ExternalLink className="h-3.5 w-3.5 text-[var(--cf-ink-3)]" />
              </Link>
            ) : null}

            <div className="px-1">
              <p className="truncate text-xs font-semibold text-[var(--cf-ink)]">{user.fullName}</p>
              <p className="truncate font-mono text-[11px] text-[var(--cf-ink-3)]">{roleLabel}</p>
            </div>

            {tourEligible ? <TourReplayButton /> : null}

            <PwaInstallButton />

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

        <div className="min-w-0 p-5 sm:p-7 lg:p-9">
          {isDemoTenant ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--cf-accent)]/25 bg-[var(--cf-accent-soft)]/50 px-4 py-2.5 text-xs">
              <p className="font-medium text-[var(--cf-ink)]">
                <span className="font-mono uppercase tracking-wider text-[var(--cf-accent)]">
                  Entorno demo · Clínica Aura
                </span>
                <span className="mx-2 text-[var(--cf-ink-3)]">|</span>
                <span>Rol activo: {roleLabel}</span>
                <span className="mx-2 text-[var(--cf-ink-3)]">|</span>
                <span className="text-[var(--cf-ink-2)]">Reinicio automático cada 24 h</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/book/clinica-aura"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-medium text-[var(--cf-ink)] transition hover:bg-[var(--cf-surface-2)]"
                >
                  <span>Ver agenda pública</span>
                  <ExternalLink className="h-3 w-3 text-[var(--cf-ink-3)]" />
                </Link>
                <Link
                  href="/demo"
                  className="inline-flex items-center rounded-full border border-[var(--cf-border-strong)] bg-[var(--cf-surface)] px-3 py-1 font-medium text-[var(--cf-ink-2)] transition hover:text-[var(--cf-ink)]"
                >
                  Cambiar vista demo
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center rounded-full bg-[var(--cf-accent)] px-3 py-1 font-medium text-[var(--cf-accent-ink)] transition hover:brightness-110"
                >
                  Crear mi negocio
                </Link>
              </div>
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </OnboardingTourProvider>
  );
}
