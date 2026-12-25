import { ImageResponse } from 'next/og';
import { hasLocale } from 'next-intl';
import { routing } from '@/i18n/routing';
import { fetchPublicTenantProfile } from '@/lib/api-client';
import { getIndustryMeta } from '@/lib/booking-seo';
import { SITE_DOMAIN } from '@/lib/legal';

export const dynamic = 'force-dynamic';
export const alt = 'Book your appointment online with CupoFlow';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

const HEX_COLOR_REGEX = /^#([0-9a-f]{6})$/i;

function hexToRgba(hex: string, alpha: number): string {
  const match = HEX_COLOR_REGEX.exec(hex);
  if (!match || !match[1]) {
    return `rgba(107, 155, 255, ${alpha})`;
  }
  const value = match[1];
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default async function BookingOpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale) ? locale : routing.defaultLocale;
  const isEn = resolvedLocale === 'en';
  let profile = null;

  try {
    profile = await fetchPublicTenantProfile(slug);
  } catch {
    profile = null;
  }

  const businessName = profile?.tenant.name ?? (isEn ? 'Online Booking' : 'Agenda en línea');
  const businessInitial = businessName.trim().charAt(0).toUpperCase() || 'C';
  const industryMeta = getIndustryMeta(profile?.tenant.industry ?? '', resolvedLocale);
  const primaryHex =
    profile?.specialists.find((item) => HEX_COLOR_REGEX.test(item.colorHex))?.colorHex ?? '#6B9BFF';
  const glowColor = hexToRgba(primaryHex, 0.28);
  const badgeBorder = hexToRgba(primaryHex, 0.45);
  const badgeBg = hexToRgba(primaryHex, 0.16);
  const topServices = profile?.services.slice(0, 3) ?? [];
  const headlineFontSize = businessName.length > 24 ? '48px' : '60px';

  const serviceCount = profile?.services.length ?? 0;
  const specialistCount = profile?.specialists.length ?? 0;
  const subtitle = profile
    ? isEn
      ? `${serviceCount} ${serviceCount === 1 ? 'service' : 'services'} · ${specialistCount} ${specialistCount === 1 ? 'specialist' : 'specialists'} · Instant confirmation`
      : `${serviceCount} ${serviceCount === 1 ? 'servicio' : 'servicios'} · ${specialistCount} ${specialistCount === 1 ? 'especialista' : 'especialistas'} · Confirmación al instante`
    : isEn
      ? 'Live 24/7 availability, no passwords, and automatic waitlist.'
      : 'Disponibilidad en vivo 24/7, sin contraseñas y con lista de espera automática.';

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
          padding: '64px 72px',
          backgroundImage: `radial-gradient(circle at 86% 18%, ${glowColor}, transparent 45%), radial-gradient(circle at 12% 88%, rgba(255, 120, 56, 0.16), transparent 42%)`,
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                width: '60px',
                height: '60px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '14px',
                backgroundColor: '#1D1B18',
                border: `1.5px solid ${badgeBorder}`,
                fontSize: '28px',
                fontWeight: 700,
                color: '#F4F1EA',
              }}
            >
              {businessInitial}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span
                style={{
                  fontSize: '26px',
                  fontWeight: 700,
                  color: '#F4F1EA',
                  letterSpacing: '-0.02em',
                  lineHeight: 1.1,
                }}
              >
                {businessName}
              </span>
              <span
                style={{
                  display: 'flex',
                  alignSelf: 'flex-start',
                  borderRadius: '999px',
                  border: `1px solid ${badgeBorder}`,
                  backgroundColor: badgeBg,
                  padding: '4px 12px',
                  fontSize: '13px',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: '#F4F1EA',
                }}
              >
                {industryMeta.label}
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
              letterSpacing: '0.06em',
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
            <span>{isEn ? '24/7 Booking · No account' : 'Reserva 24/7 · Sin cuenta'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', maxWidth: '980px' }}>
          <h1
            style={{
              fontSize: headlineFontSize,
              fontWeight: 700,
              letterSpacing: '-0.035em',
              lineHeight: 1.06,
              color: '#F4F1EA',
              margin: 0,
            }}
          >
            {profile
              ? isEn
                ? `Book your visit at ${businessName}`
                : `Reserva tu cita en ${businessName}`
              : isEn
                ? 'Book your visit online'
                : 'Reserva tu cita en línea'}
          </h1>
          <p
            style={{
              fontSize: '25px',
              lineHeight: 1.35,
              color: '#B5AEA3',
              margin: 0,
            }}
          >
            {subtitle}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '6px' }}>
            {topServices.length > 0 ? (
              topServices.map((service) => (
                <div
                  key={service.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderRadius: '999px',
                    border: '1px solid rgba(244, 241, 234, 0.18)',
                    backgroundColor: '#1D1B18',
                    padding: '10px 18px',
                    fontSize: '18px',
                    color: '#F4F1EA',
                  }}
                >
                  <span>{service.name}</span>
                  <span style={{ color: '#B5AEA3' }}>· {service.durationMinutes} min</span>
                </div>
              ))
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    borderRadius: '999px',
                    border: '1px solid rgba(244, 241, 234, 0.18)',
                    backgroundColor: '#1D1B18',
                    padding: '10px 18px',
                    fontSize: '18px',
                    color: '#F4F1EA',
                  }}
                >
                  {isEn ? 'Real-time availability' : 'Horarios en tiempo real'}
                </div>
                <div
                  style={{
                    display: 'flex',
                    borderRadius: '999px',
                    border: '1px solid rgba(255, 120, 56, 0.42)',
                    backgroundColor: 'rgba(255, 120, 56, 0.14)',
                    padding: '10px 18px',
                    fontSize: '18px',
                    color: '#FF7838',
                  }}
                >
                  {isEn ? 'Automatic waitlist' : 'Lista de espera automática'}
                </div>
              </>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            borderTop: '1px dashed rgba(244, 241, 234, 0.18)',
            paddingTop: '24px',
          }}
        >
          <span
            style={{
              fontSize: '20px',
              fontWeight: 600,
              color: '#6B9BFF',
              letterSpacing: '-0.01em',
            }}
          >
            {`${SITE_DOMAIN}/book/${slug}`}
          </span>
          <span
            style={{
              fontSize: '18px',
              color: '#B5AEA3',
            }}
          >
            {isEn ? 'CupoFlow · Automatic waitlist' : 'CupoFlow · Lista de espera automática'}
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
