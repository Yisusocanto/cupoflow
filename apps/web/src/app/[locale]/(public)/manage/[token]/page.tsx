import { notFound } from 'next/navigation';
import { ManageAppointmentView } from '@/components/booking/manage-appointment-view';
import { fetchPublicAppointment } from '@/lib/api-client';

export const dynamic = 'force-dynamic';

export default async function PublicManageAppointmentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const appointment = await fetchPublicAppointment(token);

  if (!appointment) {
    notFound();
  }

  return <ManageAppointmentView initialAppointment={appointment} />;
}
