import type { ReactNode } from 'react';
import { AuthProvider } from '@/components/auth/auth-provider';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthProvider autoRefresh>
      <DashboardShell>{children}</DashboardShell>
    </AuthProvider>
  );
}
