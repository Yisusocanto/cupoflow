import {
  escapeHtml,
  renderAppointmentReminderEmail,
  renderBookingConfirmationEmail,
  renderPasswordResetEmail,
  renderWaitlistOfferEmail,
} from './email-templates';

describe('email-templates', () => {
  it('escapes HTML special characters safely', () => {
    expect(escapeHtml('<script>alert("xss")</script> & \'test\'')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;',
    );
  });

  it('renders Spanish password reset email with CTA and escapes dynamic values', () => {
    const html = renderPasswordResetEmail({
      locale: 'es',
      fullName: 'Dra. <script>alert(1)</script>',
      tenantName: 'Clínica "Aura"',
      resetUrl: 'https://cupoflow.tech/es/reset-password/abc123',
      ttlMinutes: 30,
    });

    expect(html).toContain('<html lang="es">');
    expect(html).toContain('SEGURIDAD DE CUENTA');
    expect(html).toContain('https://cupoflow.tech/es/reset-password/abc123');
    expect(html).toContain('30 minutos');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Clínica &quot;Aura&quot;');
  });

  it('renders English password reset email cleanly', () => {
    const html = renderPasswordResetEmail({
      locale: 'en',
      fullName: 'Dr. Hannah Mercer',
      tenantName: 'Aura Dental',
      resetUrl: 'https://cupoflow.tech/reset-password/xyz',
      ttlMinutes: 30,
    });

    expect(html).toContain('<html lang="en">');
    expect(html).toContain('ACCOUNT SECURITY');
    expect(html).toContain('Reset your password');
    expect(html).toContain('30 minutes');
    expect(html).toContain('Sent via CupoFlow');
    expect(html).toContain(
      'https://cupoflow.tech/register?utm_source=transactional_email&amp;utm_medium=powered_by',
    );
  });

  it('renders booking confirmation email in both locales', () => {
    const esHtml = renderBookingConfirmationEmail({
      locale: 'es',
      customerName: 'Mariana Mendoza',
      tenantName: 'Studio Norte',
      serviceName: 'Limpieza Dental',
      specialistName: 'Dra. Sofía Morales',
      localTime: '24/12/2026 10:00',
      durationMinutes: 45,
      priceLabel: '65.00 USD',
      manageUrl: 'https://cupoflow.tech/es/manage/tok-1',
    });

    expect(esHtml).toContain('RESERVA REGISTRADA');
    expect(esHtml).toContain('Limpieza Dental');
    expect(esHtml).toContain('https://cupoflow.tech/es/manage/tok-1');

    const enHtml = renderBookingConfirmationEmail({
      locale: 'en',
      customerName: 'Olivia Carter',
      tenantName: 'North Studio',
      serviceName: 'Deep Cleaning',
      specialistName: 'Dr. Hannah Mercer',
      localTime: 'Dec 24, 2026 · 10:00 AM',
      durationMinutes: 45,
      priceLabel: '110.00 USD',
      manageUrl: 'https://cupoflow.tech/manage/tok-1',
    });

    expect(enHtml).toContain('<html lang="en">');
    expect(enHtml).toContain('BOOKING REGISTERED');
    expect(enHtml).toContain('Your appointment is booked');
    expect(enHtml).toContain('View or manage booking');
  });

  it('renders appointment reminder email with stage badge in both locales', () => {
    const esHtml = renderAppointmentReminderEmail({
      locale: 'es',
      customerName: 'Carlos Briceño',
      tenantName: 'Barbería Central',
      serviceName: 'Corte clásico',
      specialistName: 'Mateo Vargas',
      localTime: '24/12/2026 16:00',
      stage: '3h',
      manageUrl: 'https://cupoflow.tech/es/manage/tok-2',
    });
    expect(esHtml).toContain('RECORDATORIO 3H');

    const enHtml = renderAppointmentReminderEmail({
      locale: 'en',
      customerName: 'Liam Anderson',
      tenantName: 'Central Barber',
      serviceName: 'Classic Cut',
      specialistName: 'Ethan Brooks',
      localTime: 'Dec 24, 2026 · 4:00 PM',
      stage: '24h',
      manageUrl: 'https://cupoflow.tech/manage/tok-2',
    });
    expect(enHtml).toContain('REMINDER 24H');
    expect(enHtml).toContain('Your appointment is tomorrow');
  });

  it('renders waitlist offer email with exclusivity window and claim CTA in both locales', () => {
    const esHtml = renderWaitlistOfferEmail({
      locale: 'es',
      customerName: 'Daniela León',
      tenantName: 'Clínica Sol',
      serviceName: 'Hidratación Facial',
      specialistName: 'Dra. Valeria Ríos',
      localTime: '24/12/2026 15:00',
      ttlMinutes: 15,
      claimUrl: 'https://cupoflow.tech/es/claim/tok-3',
    });

    expect(esHtml).toContain('CUPO LIBERADO');
    expect(esHtml).toContain('15 minutos');
    expect(esHtml).toContain(
      'https://cupoflow.tech/es?utm_source=transactional_email&amp;utm_medium=powered_by',
    );
    expect(esHtml).toContain(
      'https://cupoflow.tech/es/register?utm_source=transactional_email&amp;utm_medium=powered_by',
    );

    const enHtml = renderWaitlistOfferEmail({
      locale: 'en',
      customerName: 'Emma Hayes',
      tenantName: 'Sol Clinic',
      serviceName: 'Clinical Facial Hydration',
      specialistName: 'Dr. Claire Bennett',
      localTime: 'Dec 24, 2026 · 3:00 PM',
      ttlMinutes: 15,
      claimUrl: 'https://cupoflow.tech/claim/tok-3',
    });

    expect(enHtml).toContain('SLOT AVAILABLE');
    expect(enHtml).toContain('15 minutes');
    expect(enHtml).toContain('Claim slot now');
    expect(enHtml).toContain(
      'https://cupoflow.tech/?utm_source=transactional_email&amp;utm_medium=powered_by',
    );
  });
});
