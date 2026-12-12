import { notFound } from 'next/navigation';
import { BookingFlow } from '@/components/booking/booking-flow';
import { fetchPublicTenantProfile } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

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
