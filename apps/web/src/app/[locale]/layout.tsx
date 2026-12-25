import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { Analytics } from '@vercel/analytics/next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { Geist, Geist_Mono, Schibsted_Grotesk } from 'next/font/google';
import { PwaRegister } from '@/components/pwa/pwa-client';
import { routing } from '@/i18n/routing';
import { SITE_URL } from '@/lib/legal';
import '../globals.css';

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

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#eceae5' },
    { media: '(prefers-color-scheme: dark)', color: '#141311' },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'common.metadata' });
  const title = t('title');
  const description = t('description');

  return {
    metadataBase: new URL(SITE_URL),
    applicationName: 'CupoFlow',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: 'CupoFlow',
    },
    title: {
      default: title,
      template: t('titleTemplate'),
    },
    description,
    openGraph: {
      type: 'website',
      locale: resolvedLocale === 'en' ? 'en_US' : 'es_ES',
      alternateLocale: resolvedLocale === 'en' ? ['es_ES'] : ['en_US'],
      url: resolvedLocale === 'en' ? SITE_URL : `${SITE_URL}/es`,
      siteName: 'CupoFlow',
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      className={`${schibstedGrotesk.variable} ${geistSans.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased selection:bg-[var(--cf-accent)] selection:text-[var(--cf-accent-ink)]">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <PwaRegister />
          {children}
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
