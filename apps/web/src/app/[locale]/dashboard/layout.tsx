import type { Metadata } from 'next';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import type { AppLocale } from '@cupoflow/shared';
import { AuthProvider } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';
import { routing } from '@/i18n/routing';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale: AppLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'dashboard' });

  return {
    title: t('metaTitle'),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider autoRefresh>
      <DashboardShell>{children}</DashboardShell>
    </AuthProvider>
  );
}
