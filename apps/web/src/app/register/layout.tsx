import type { Metadata } from 'next';
import { SITE_URL } from '@/lib/legal';

const REGISTER_DESCRIPTION =
  'Crea la cuenta de tu clínica, barbería o estudio en la Beta Pública gratuita de CupoFlow. Activa reservas online 24/7 y lista de espera automática en minutos.';

export const metadata: Metadata = {
  title: 'Crear cuenta gratis',
  description: REGISTER_DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/register`,
  },
  openGraph: {
    title: 'Crear cuenta gratis | CupoFlow',
    description: REGISTER_DESCRIPTION,
    url: `${SITE_URL}/register`,
    siteName: 'CupoFlow',
    locale: 'es_ES',
    type: 'website',
  },
};

export default function RegisterLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
