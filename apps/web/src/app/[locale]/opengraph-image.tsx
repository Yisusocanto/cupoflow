import { ImageResponse } from 'next/og';
import { hasLocale } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { SITE_DOMAIN } from '@/lib/legal';

export const alt = 'CupoFlow — Online booking & automatic slot recovery';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const t = await getTranslations({ locale: resolvedLocale, namespace: 'common.metadata' });

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#141311',
          color: '#F4F1EA',
          padding: '68px 76px',
          position: 'relative',
          backgroundImage:
            'radial-gradient(circle at 82% 18%, rgba(107, 155, 255, 0.22), transparent 44%), radial-gradient(circle at 18% 88%, rgba(255, 120, 56, 0.16), transparent 42%)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
              <rect
                x="1"
                y="1"
                width="62"
                height="62"
                rx="14"
                fill="#1D1B18"
                stroke="#3B3833"
                strokeWidth="1.5"
              />
              <g transform="translate(32 32) scale(0.78) translate(-32 -32)">
                <path
                  d="M 47.0 18.0 A 20.5 20.5 0 1 0 30.0 52.4"
                  stroke="#6B9BFF"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 24.5 34.5 C 29.5 42.5, 42.5 42.5, 49.5 31.5"
                  stroke="#FF7838"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <circle cx="49.5" cy="31.5" r="3.6" fill="#F4F1EA" />
              </g>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span
                style={{
                  fontSize: '36px',
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  color: '#F4F1EA',
                  lineHeight: 1,
                }}
              >
                CupoFlow
              </span>
              <span
                style={{
                  fontSize: '14px',
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: '#B5AEA3',
                  marginTop: '6px',
                }}
              >
                {t('ogTagline')}
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderRadius: '999px',
              border: '1px solid rgba(54, 211, 153, 0.45)',
              backgroundColor: 'rgba(54, 211, 153, 0.14)',
              padding: '10px 20px',
              fontSize: '15px',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#36D399',
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#36D399',
              }}
            />
            <span>{t('ogBadge')}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '940px' }}>
          <h1
            style={{
              fontSize: '68px',
              fontWeight: 700,
              letterSpacing: '-0.04em',
              lineHeight: 1.03,
              color: '#F4F1EA',
              margin: 0,
            }}
          >
            {t('ogHeadline')}
          </h1>
          <p
            style={{
              fontSize: '26px',
              lineHeight: 1.38,
              color: '#B5AEA3',
              margin: 0,
            }}
          >
            {t('ogSubtitle')}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            borderTop: '1px dashed rgba(244, 241, 234, 0.18)',
            paddingTop: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                display: 'flex',
                borderRadius: '999px',
                border: '1px solid rgba(244, 241, 234, 0.16)',
                backgroundColor: '#1D1B18',
                padding: '10px 20px',
                fontSize: '18px',
                color: '#F4F1EA',
              }}
            >
              {t('ogPill1')}
            </div>
            <div
              style={{
                display: 'flex',
                borderRadius: '999px',
                border: '1px solid rgba(255, 120, 56, 0.4)',
                backgroundColor: 'rgba(255, 120, 56, 0.14)',
                padding: '10px 20px',
                fontSize: '18px',
                color: '#FF7838',
              }}
            >
              {t('ogPill2')}
            </div>
          </div>

          <span
            style={{
              fontSize: '22px',
              fontWeight: 600,
              color: '#6B9BFF',
              letterSpacing: '-0.02em',
            }}
          >
            {SITE_DOMAIN}
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
