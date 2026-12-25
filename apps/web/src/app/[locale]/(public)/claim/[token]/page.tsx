import { notFound } from 'next/navigation';
import { ClaimOfferView } from '@/components/booking/claim-offer-view';
import { fetchPublicOffer } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

export default async function PublicClaimOfferPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const offer = await fetchPublicOffer(token);

  if (!offer) {
    notFound();
  }

  return <ClaimOfferView initialOffer={offer} />;
}
