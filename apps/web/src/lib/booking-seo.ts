import type { AppLocale, PublicTenantProfile } from '@cupoflow/shared';

export interface IndustryMeta {
  label: string;
  schemaType: string;
}

const INDUSTRY_META_BY_LOCALE: Record<AppLocale, Record<string, IndustryMeta>> = {
  en: {
    clinic: { label: 'Clinic & Healthcare', schemaType: 'MedicalClinic' },
    barbershop: { label: 'Barbershop & Salon', schemaType: 'HairSalon' },
    physio: { label: 'Physiotherapy & Practice', schemaType: 'MedicalBusiness' },
    wellness: { label: 'Wellness Studio', schemaType: 'HealthAndBeautyBusiness' },
  },
  es: {
    clinic: { label: 'Clínica y Salud', schemaType: 'MedicalClinic' },
    barbershop: { label: 'Barbería y Salón', schemaType: 'HairSalon' },
    physio: { label: 'Fisioterapia y Consultorio', schemaType: 'MedicalBusiness' },
    wellness: { label: 'Estudio de Bienestar', schemaType: 'HealthAndBeautyBusiness' },
  },
};

const DEFAULT_INDUSTRY_META: Record<AppLocale, IndustryMeta> = {
  en: { label: 'Online booking', schemaType: 'LocalBusiness' },
  es: { label: 'Reservas en línea', schemaType: 'LocalBusiness' },
};

export function getIndustryMeta(industry: string, locale: AppLocale = 'en'): IndustryMeta {
  return (
    INDUSTRY_META_BY_LOCALE[locale][industry.trim().toLowerCase()] ?? DEFAULT_INDUSTRY_META[locale]
  );
}

export function buildBookingDescription(
  profile: PublicTenantProfile,
  locale: AppLocale = 'en',
): string {
  const serviceNames = profile.services.slice(0, 3).map((service) => service.name);
  if (locale === 'en') {
    if (serviceNames.length > 0) {
      return `Book ${serviceNames.join(', ')} at ${profile.tenant.name}. Live 24/7 availability, no passwords, and automatic waitlist.`;
    }
    return `Book online at ${profile.tenant.name} in seconds — no account or password required. Live availability and automatic waitlist.`;
  }
  if (serviceNames.length > 0) {
    return `Agenda ${serviceNames.join(', ')} en ${profile.tenant.name}. Disponibilidad en vivo 24/7, sin contraseñas y con lista de espera automática.`;
  }
  return `Agenda tu cita en línea en ${profile.tenant.name} en segundos, sin crear cuentas ni contraseñas. Disponibilidad en vivo y lista de espera automática.`;
}

export function buildBookingJsonLd(
  profile: PublicTenantProfile,
  canonicalUrl: string,
  locale: AppLocale = 'en',
): Record<string, unknown> {
  const industryMeta = getIndustryMeta(profile.tenant.industry, locale);
  const description = buildBookingDescription(profile, locale);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': industryMeta.schemaType,
    name: profile.tenant.name,
    url: canonicalUrl,
    description,
    inLanguage: locale,
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: canonicalUrl,
      },
      result: {
        '@type': 'Reservation',
        name:
          locale === 'en'
            ? `Booking at ${profile.tenant.name}`
            : `Reserva en ${profile.tenant.name}`,
      },
    },
  };

  if (profile.services.length > 0) {
    jsonLd.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name:
        locale === 'en'
          ? `${profile.tenant.name} services`
          : `Servicios de ${profile.tenant.name}`,
      itemListElement: profile.services.map((service) => ({
        '@type': 'Offer',
        price: (service.priceCents / 100).toFixed(2),
        priceCurrency: service.currency,
        itemOffered: {
          '@type': 'Service',
          name: service.name,
          ...(service.description ? { description: service.description } : {}),
        },
      })),
    };
  }

  return jsonLd;
}

export function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
