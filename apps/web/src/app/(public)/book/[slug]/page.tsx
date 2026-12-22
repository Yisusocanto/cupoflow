import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BookingFlow } from '@/components/booking/booking-flow';
import { fetchPublicTenantProfile } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await fetchPublicTenantProfile(slug);

  if (!profile) {
    return {
      title: 'Negocio no encontrado',
      robots: { index: false, follow: false },
    };
  }

  const title = `Reserva en ${profile.tenant.name}`;
  const description = `Agenda tu cita en línea en ${profile.tenant.name} en segundos, sin crear cuentas ni contraseñas. Disponibilidad en vivo y lista de espera automática.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function PublicBookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await fetchPublicTenantProfile(slug);

  if (!profile) {
    notFound();
  }

  return <BookingFlow profile={profile} />;
}
