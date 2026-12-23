import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/legal';

const DEMO_DESCRIPTION =
  'Recorre en un clic el panel operativo real de Clínica Aura Dental & Estética con 30 días de datos simulados, métricas de ingresos recuperados y reserva pública sin registro.';

export const metadata: Metadata = {
  title: 'Demo interactivo — Clínica Aura',
  description: DEMO_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/demo`,
  },
  openGraph: {
    title: 'Demo interactivo — Clínica Aura | CupoFlow',
    description: DEMO_DESCRIPTION,
    url: `${SITE_URL}/demo`,
    siteName: 'CupoFlow',
    locale: 'es_ES',
    type: 'website',
  },
};

export default function DemoLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
