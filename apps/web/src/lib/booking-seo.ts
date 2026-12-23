import type { PublicTenantProfile } from '@cupoflow/shared';

export interface IndustryMeta {
  label: string;
  schemaType: string;
}

const INDUSTRY_META_MAP: Record<string, IndustryMeta> = {
  clinic: { label: 'Clínica y Salud', schemaType: 'MedicalClinic' },
  barbershop: { label: 'Barbería y Salón', schemaType: 'HairSalon' },
  physio: { label: 'Fisioterapia y Consultorio', schemaType: 'MedicalBusiness' },
  wellness: { label: 'Estudio de Bienestar', schemaType: 'HealthAndBeautyBusiness' },
};

const DEFAULT_INDUSTRY_META: IndustryMeta = {
  label: 'Reservas en línea',
  schemaType: 'LocalBusiness',
};

export function getIndustryMeta(industry: string): IndustryMeta {
  return INDUSTRY_META_MAP[industry.trim().toLowerCase()] ?? DEFAULT_INDUSTRY_META;
}

export function buildBookingDescription(profile: PublicTenantProfile): string {
  const serviceNames = profile.services.slice(0, 3).map((service) => service.name);
  if (serviceNames.length > 0) {
    const serviceList = serviceNames.join(', ');
    return `Agenda ${serviceList} en ${profile.tenant.name}. Disponibilidad en vivo 24/7, sin contraseñas y con lista de espera automática.`;
  }

  return `Agenda tu cita en línea en ${profile.tenant.name} en segundos, sin crear cuentas ni contraseñas. Disponibilidad en vivo y lista de espera automática.`;
}

export function buildBookingJsonLd(
  profile: PublicTenantProfile,
  canonicalUrl: string,
): Record<string, unknown> {
  const industryMeta = getIndustryMeta(profile.tenant.industry);
  const description = buildBookingDescription(profile);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': industryMeta.schemaType,
    name: profile.tenant.name,
    url: canonicalUrl,
    description,
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: canonicalUrl,
      },
      result: {
        '@type': 'Reservation',
        name: `Reserva en ${profile.tenant.name}`,
      },
    },
  };

  if (profile.services.length > 0) {
    jsonLd.hasOfferCatalog = {
      '@type': 'OfferCatalog',
      name: `Servicios de ${profile.tenant.name}`,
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
