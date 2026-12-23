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

  it('renders password reset email with CTA and escapes dynamic values', () => {
    const html = renderPasswordResetEmail({
      fullName: 'Dra. <script>alert(1)</script>',
      tenantName: 'Clínica "Aura"',
      resetUrl: 'https://cupoflow.tech/reset-password/abc123',
      ttlMinutes: 30,
    });

    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('SEGURIDAD DE CUENTA');
    expect(html).toContain('https://cupoflow.tech/reset-password/abc123');
    expect(html).toContain('30 minutos');
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Clínica &quot;Aura&quot;');
  });

  it('renders booking confirmation email with appointment summary rows', () => {
    const html = renderBookingConfirmationEmail({
      customerName: 'Mariana Mendoza',
      tenantName: 'Studio Norte',
      serviceName: 'Limpieza Dental',
      specialistName: 'Dra. Sofía Morales',
      localTime: '24/12/2026 10:00',
      durationMinutes: 45,
      priceLabel: '65.00 USD',
      manageUrl: 'https://cupoflow.tech/manage/tok-1',
    });

    expect(html).toContain('RESERVA REGISTRADA');
    expect(html).toContain('Limpieza Dental');
    expect(html).toContain('Dra. Sofía Morales');
    expect(html).toContain('24/12/2026 10:00');
    expect(html).toContain('45 min');
    expect(html).toContain('65.00 USD');
    expect(html).toContain('https://cupoflow.tech/manage/tok-1');
  });

  it('renders appointment reminder email with stage badge', () => {
    const html = renderAppointmentReminderEmail({
      customerName: 'Carlos Briceño',
      tenantName: 'Barbería Central',
      serviceName: 'Corte clásico',
      specialistName: 'Mateo Vargas',
      localTime: '24/12/2026 16:00',
      stage: '3h',
      manageUrl: 'https://cupoflow.tech/manage/tok-2',
    });

    expect(html).toContain('RECORDATORIO 3H');
    expect(html).toContain('Barbería Central');
    expect(html).toContain('Corte clásico');
    expect(html).toContain('https://cupoflow.tech/manage/tok-2');
  });

  it('renders waitlist offer email with exclusivity window and claim CTA', () => {
    const html = renderWaitlistOfferEmail({
      customerName: 'Daniela León',
      tenantName: 'Clínica Sol',
      serviceName: 'Hidratación Facial',
      specialistName: 'Dra. Valeria Ríos',
      localTime: '24/12/2026 15:00',
      ttlMinutes: 15,
      claimUrl: 'https://cupoflow.tech/claim/tok-3',
    });

    expect(html).toContain('CUPO LIBERADO');
    expect(html).toContain('15 minutos');
    expect(html).toContain('Hidratación Facial');
    expect(html).toContain('https://cupoflow.tech/claim/tok-3');
    expect(html).toContain(
      'https://cupoflow.tech/?utm_source=transactional_email&amp;utm_medium=powered_by',
    );
    expect(html).toContain(
      'https://cupoflow.tech/register?utm_source=transactional_email&amp;utm_medium=powered_by',
    );
  });
});
