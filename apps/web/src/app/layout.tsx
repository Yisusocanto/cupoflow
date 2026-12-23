import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { Geist, Geist_Mono, Schibsted_Grotesk } from 'next/font/google';
import { PwaRegister } from '@/components/pwa/pwa-client';
import { SITE_URL } from '@/lib/legal';
import './globals.css';

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const THEME_INIT_SCRIPT =
  'try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){var m=document.querySelector(\'meta[name="color-scheme"]\');if(m){m.setAttribute("content",s);}}}catch(e){}';

const SITE_DESCRIPTION =
  'Convierte cancelaciones de última hora en citas confirmadas automáticamente. Reservas 24/7, control de especialistas y lista de espera inteligente para clínicas, barberías y estudios.';

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#eceae5' },
    { media: '(prefers-color-scheme: dark)', color: '#141311' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'CupoFlow',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'CupoFlow',
  },
  title: {
    default: 'CupoFlow — Agenda online y recuperación automática de turnos',
    template: '%s | CupoFlow',
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: SITE_URL,
    siteName: 'CupoFlow',
    title: 'CupoFlow — Agenda online y recuperación automática de turnos',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CupoFlow — Agenda online y recuperación automática de turnos',
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${schibstedGrotesk.variable} ${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased selection:bg-[var(--cf-accent)] selection:text-[var(--cf-accent-ink)]">
        <PwaRegister />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
