import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'CupoFlow — Gestión de Turnos y Recuperación de Huecos',
  description:
    'Plataforma multi-tenant para reservas, lista de espera dinámica y relleno automático de huecos.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${plusJakarta.className} antialiased`}>{children}</body>
    </html>
  );
}
