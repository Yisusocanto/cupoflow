import type { AppLocale } from '@cupoflow/shared';
import { DateTime } from 'luxon';

export function buildLocalizedWebUrl(baseUrl: string, locale: AppLocale, path: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (locale === 'es') {
    return `${normalizedBase}/es${normalizedPath}`;
  }
  return `${normalizedBase}${normalizedPath}`;
}

export function formatNotificationDateTime(
  date: Date | string,
  timezone: string,
  locale: AppLocale,
): string {
  const dt =
    typeof date === 'string'
      ? DateTime.fromISO(date, { zone: timezone })
      : DateTime.fromJSDate(date, { zone: timezone });
  if (locale === 'en') {
    return dt.setLocale('en').toFormat('MMM d, yyyy · h:mm a');
  }
  return dt.setLocale('es').toFormat('dd/MM/yyyy HH:mm');
}

export interface EmailShellStrings {
  fallbackInstructions: string;
  sentVia: string;
  ctaPromo: string;
  registerUrl: string;
  homeUrl: string;
}

const SHELL_STRINGS: Record<AppLocale, EmailShellStrings> = {
  en: {
    fallbackInstructions: 'If the button does not work, copy and paste this link into your browser:',
    sentVia: 'Sent via CupoFlow',
    ctaPromo: 'Manage appointments? Create your free booking page',
    registerUrl: 'https://cupoflow.tech/register?utm_source=transactional_email&amp;utm_medium=powered_by',
    homeUrl: 'https://cupoflow.tech/?utm_source=transactional_email&amp;utm_medium=powered_by',
  },
  es: {
    fallbackInstructions: 'Si el botón no funciona, copia y pega este enlace en tu navegador:',
    sentVia: 'Enviado a través de CupoFlow',
    ctaPromo: '¿Gestionas citas? Crea tu agenda gratis',
    registerUrl: 'https://cupoflow.tech/es/register?utm_source=transactional_email&amp;utm_medium=powered_by',
    homeUrl: 'https://cupoflow.tech/es?utm_source=transactional_email&amp;utm_medium=powered_by',
  },
};

export function getEmailShellStrings(locale: AppLocale): EmailShellStrings {
  return SHELL_STRINGS[locale];
}

export function getPasswordResetMessages(
  locale: AppLocale,
  params: { fullName: string; tenantName: string; resetUrl: string; ttlMinutes: number },
) {
  if (locale === 'en') {
    return {
      subject: `Reset your password for ${params.tenantName}`,
      preheader: `Link to reset your password for ${params.tenantName} (valid for ${params.ttlMinutes} minutes).`,
      badgeLabel: 'ACCOUNT SECURITY',
      heading: 'Reset your password',
      greeting: `Hi ${params.fullName},`,
      paragraphs: [
        `We received a request to reset the password for your account at ${params.tenantName}.`,
        `Click the button below to choose a new password. This link is valid for ${params.ttlMinutes} minutes and can only be used once.`,
      ],
      ctaLabel: 'Reset password',
      footnote:
        'If you did not request this change, you can safely ignore this email. Your current password will remain unchanged.',
      textBody: [
        `Hi ${params.fullName},`,
        '',
        `We received a request to reset your password for ${params.tenantName} (CupoFlow).`,
        `Open the link below to create a new password (valid for ${params.ttlMinutes} minutes):`,
        params.resetUrl,
        '',
        'If you did not make this request, you can safely ignore this email.',
      ].join('\n'),
    };
  }

  return {
    subject: `Restablece tu contraseña en ${params.tenantName}`,
    preheader: `Enlace para restablecer tu contraseña en ${params.tenantName} (válido por ${params.ttlMinutes} minutos).`,
    badgeLabel: 'SEGURIDAD DE CUENTA',
    heading: 'Restablece tu contraseña',
    greeting: `Hola ${params.fullName},`,
    paragraphs: [
      `Recibimos una solicitud para restablecer la contraseña de tu cuenta en ${params.tenantName}.`,
      `Haz clic en el botón de abajo para elegir una nueva contraseña. El enlace es válido por ${params.ttlMinutes} minutos y solo puede utilizarse una vez.`,
    ],
    ctaLabel: 'Restablecer contraseña',
    footnote:
      'Si no solicitaste este cambio, puedes ignorar este correo de forma segura. Tu contraseña actual no será modificada.',
    textBody: [
      `Hola ${params.fullName},`,
      '',
      `Recibimos una solicitud para restablecer tu contraseña en ${params.tenantName} (CupoFlow).`,
      `Abre el siguiente enlace para crear una nueva contraseña (válido por ${params.ttlMinutes} minutos):`,
      params.resetUrl,
      '',
      'Si no realizaste esta solicitud, puedes ignorar este correo.',
    ].join('\n'),
  };
}

export function getBookingConfirmationMessages(
  locale: AppLocale,
  params: {
    customerName: string;
    tenantName: string;
    serviceName: string;
    specialistName: string;
    localTime: string;
    durationMinutes: number;
    priceLabel: string;
    manageUrl: string;
  },
) {
  if (locale === 'en') {
    return {
      subject: `Booking confirmed at ${params.tenantName} (${params.localTime})`,
      preheader: `Your booking for ${params.serviceName} at ${params.tenantName} on ${params.localTime} is registered.`,
      badgeLabel: 'BOOKING REGISTERED',
      heading: 'Your appointment is booked',
      greeting: `Hi ${params.customerName},`,
      paragraphs: [
        `Thanks for booking with ${params.tenantName}. Here is your appointment summary for easy reference:`,
      ],
      details: [
        { label: 'Service', value: params.serviceName },
        { label: 'Specialist', value: params.specialistName },
        { label: 'Date & time', value: params.localTime },
        { label: 'Duration', value: `${params.durationMinutes} min` },
        { label: 'Price', value: params.priceLabel },
      ],
      ctaLabel: 'View or manage booking',
      footnote:
        'Use the link above to confirm your attendance or cancel ahead of time if your plans change.',
      textBody: `Hi ${params.customerName}, your appointment at ${params.tenantName} for ${params.serviceName} with ${params.specialistName} is booked for ${params.localTime} (${params.durationMinutes} min, ${params.priceLabel}). Manage or confirm your attendance here: ${params.manageUrl}`,
    };
  }

  return {
    subject: `Reserva registrada en ${params.tenantName} (${params.localTime})`,
    preheader: `Tu reserva de ${params.serviceName} en ${params.tenantName} el ${params.localTime} quedó registrada.`,
    badgeLabel: 'RESERVA REGISTRADA',
    heading: 'Tu cita quedó registrada',
    greeting: `Hola ${params.customerName},`,
    paragraphs: [
      `Gracias por agendar con ${params.tenantName}. Aquí tienes el resumen de tu reserva para que la tengas siempre a mano:`,
    ],
    details: [
      { label: 'Servicio', value: params.serviceName },
      { label: 'Especialista', value: params.specialistName },
      { label: 'Fecha y hora', value: params.localTime },
      { label: 'Duración', value: `${params.durationMinutes} min` },
      { label: 'Tarifa', value: params.priceLabel },
    ],
    ctaLabel: 'Ver o gestionar mi cita',
    footnote:
      'Desde el enlace podrás confirmar tu asistencia o cancelar con anticipación si surge un imprevisto.',
    textBody: `Hola ${params.customerName}, tu cita en ${params.tenantName} para ${params.serviceName} con ${params.specialistName} quedó registrada el ${params.localTime} (${params.durationMinutes} min, ${params.priceLabel}). Gestiona o confirma tu asistencia aquí: ${params.manageUrl}`,
  };
}

export function getAppointmentReminderMessages(
  locale: AppLocale,
  params: {
    customerName: string;
    tenantName: string;
    serviceName: string;
    specialistName: string;
    localTime: string;
    stage: '24h' | '3h';
    manageUrl: string;
  },
) {
  if (locale === 'en') {
    const stageLabel = params.stage === '24h' ? 'tomorrow' : 'in a few hours';
    return {
      subject: `Appointment reminder (${params.stage}) — ${params.tenantName}`,
      telegramSubject: `Appointment reminder (${params.stage})`,
      preheader: `Reminder for your appointment ${stageLabel} at ${params.tenantName} (${params.localTime}).`,
      badgeLabel: `REMINDER ${params.stage.toUpperCase()}`,
      heading: `Your appointment is ${stageLabel}`,
      greeting: `Hi ${params.customerName},`,
      paragraphs: [
        `This is a friendly reminder about your upcoming appointment at ${params.tenantName}. Please confirm your attendance or let us know if you need to reschedule.`,
      ],
      details: [
        { label: 'Service', value: params.serviceName },
        { label: 'Specialist', value: params.specialistName },
        { label: 'Date & time', value: params.localTime },
        { label: 'Business', value: params.tenantName },
      ],
      ctaLabel: 'Confirm or manage booking',
      manageButtonLabel: 'Manage appointment',
      textBody: `Reminder (${params.stage}): you have an appointment for ${params.serviceName} with ${params.specialistName} at ${params.tenantName} on ${params.localTime}. Manage or confirm your attendance here: ${params.manageUrl}`,
    };
  }

  const stageLabel = params.stage === '24h' ? 'mañana' : 'en unas horas';
  return {
    subject: `Recordatorio de cita (${params.stage}) — ${params.tenantName}`,
    telegramSubject: `Recordatorio de cita (${params.stage})`,
    preheader: `Recordatorio de tu cita ${stageLabel} en ${params.tenantName} (${params.localTime}).`,
    badgeLabel: `RECORDATORIO ${params.stage.toUpperCase()}`,
    heading: `Tu cita es ${stageLabel}`,
    greeting: `Hola ${params.customerName},`,
    paragraphs: [
      `Te recordamos los detalles de tu próxima cita en ${params.tenantName}. Por favor confirma tu asistencia o avísanos si necesitas reprogramar.`,
    ],
    details: [
      { label: 'Servicio', value: params.serviceName },
      { label: 'Especialista', value: params.specialistName },
      { label: 'Fecha y hora', value: params.localTime },
      { label: 'Negocio', value: params.tenantName },
    ],
    ctaLabel: 'Confirmar o gestionar cita',
    manageButtonLabel: 'Gestionar cita',
    textBody: `Recordatorio (${params.stage}): tienes una cita de ${params.serviceName} con ${params.specialistName} en ${params.tenantName} el ${params.localTime}. Gestiona o confirma tu asistencia aquí: ${manageUrlFallback(params.manageUrl)}`,
  };
}

function manageUrlFallback(url: string): string {
  return url;
}

export function getWaitlistOfferMessages(
  locale: AppLocale,
  params: {
    customerName: string;
    tenantName: string;
    serviceName: string;
    specialistName: string;
    localTime: string;
    ttlMinutes: number;
    claimUrl: string;
  },
) {
  if (locale === 'en') {
    return {
      subject: `Slot opened at ${params.tenantName} (${params.localTime})`,
      shortSubject: `Slot opened at ${params.tenantName}`,
      preheader: `A slot just opened at ${params.tenantName} on ${params.localTime}. You have ${params.ttlMinutes} min to claim it.`,
      badgeLabel: `SLOT AVAILABLE · ${params.ttlMinutes} MIN`,
      heading: 'A spot opened up for you',
      greeting: `Hi ${params.customerName},`,
      paragraphs: [
        `An appointment matching your waitlist request at ${params.tenantName} was just cancelled.`,
        `We are holding this slot exclusively for you for ${params.ttlMinutes} minutes. Confirm it now to lock it in.`,
      ],
      details: [
        { label: 'Service', value: params.serviceName },
        { label: 'Specialist', value: params.specialistName },
        { label: 'Available time', value: params.localTime },
        { label: 'Exclusive hold', value: `${params.ttlMinutes} minutes` },
      ],
      ctaLabel: 'Claim slot now',
      footnote:
        'If you do not claim the slot before the hold expires, it will automatically be offered to the next person on the waitlist.',
      textBody: `Hi ${params.customerName}, a slot opened up at ${params.tenantName} for ${params.serviceName} with ${params.specialistName} on ${params.localTime}. You have ${params.ttlMinutes} minutes to claim it at: ${params.claimUrl}`,
      claimButtonLabel: 'Claim slot',
      declineButtonLabel: 'Pass offer',
    };
  }

  return {
    subject: `Cupo liberado en ${params.tenantName} (${params.localTime})`,
    shortSubject: `Cupo liberado en ${params.tenantName}`,
    preheader: `Se liberó un cupo en ${params.tenantName} el ${params.localTime}. Tienes ${params.ttlMinutes} min para reclamarlo.`,
    badgeLabel: `CUPO LIBERADO · ${params.ttlMinutes} MIN`,
    heading: 'Se liberó un espacio para ti',
    greeting: `Hola ${params.customerName},`,
    paragraphs: [
      `Acaba de cancelarse un turno compatible con tu solicitud en la lista de espera de ${params.tenantName}.`,
      `Hemos reservado este horario exclusivamente para ti durante ${params.ttlMinutes} minutos. Confírmalo cuanto antes para asegurarlo.`,
    ],
    details: [
      { label: 'Servicio', value: params.serviceName },
      { label: 'Especialista', value: params.specialistName },
      { label: 'Horario disponible', value: params.localTime },
      { label: 'Exclusividad', value: `${params.ttlMinutes} minutos` },
    ],
    ctaLabel: 'Reclamar turno ahora',
    footnote:
      'Si no reclamas el turno antes de que termine el plazo, el espacio se ofrecerá automáticamente al siguiente cliente en espera.',
    textBody: `Hola ${params.customerName}, se liberó un espacio en ${params.tenantName} para ${params.serviceName} con ${params.specialistName} el ${params.localTime}. Tienes ${params.ttlMinutes} minutos para reclamarlo en: ${params.claimUrl}`,
    claimButtonLabel: 'Reclamar hueco',
    declineButtonLabel: 'Pasar oferta',
  };
}

export function getTelegramWebhookMessages(locale: AppLocale) {
  if (locale === 'en') {
    return {
      claimSuccessToast: 'Appointment confirmed',
      claimSuccessText: (tenantName: string, serviceName: string, specialistName: string, localTime: string) =>
        `Your appointment at ${tenantName} is confirmed: ${serviceName} with ${specialistName} on ${localTime}.`,
      claimUnavailableToast: 'This offer is no longer available',
      claimUnavailableText:
        'This offer has expired or was already claimed. You will continue receiving alerts if another slot opens up.',
      declineSuccessToast: 'Offer released',
      declineSuccessText:
        'Got it. We released this slot for the next person on the waitlist.',
      declineInactiveToast: 'This offer is no longer active',
      startHelpText:
        'Hi! To receive automated alerts from CupoFlow, open the Telegram link shown after confirming your booking or joining the waitlist.',
      invalidLinkText:
        'This link is invalid or has expired. Please open a fresh link from your booking page on CupoFlow.',
      linkConfirmedSubject: 'Telegram connected',
      linkConfirmedText: (tenantName: string) =>
        `Your Telegram is now connected with ${tenantName}. We will notify you here when a slot opens up or before your appointment.`,
    };
  }

  return {
    claimSuccessToast: 'Cita confirmada',
    claimSuccessText: (tenantName: string, serviceName: string, specialistName: string, localTime: string) =>
      `Tu cita quedó confirmada en ${tenantName}: ${serviceName} con ${specialistName} el ${localTime}.`,
    claimUnavailableToast: 'Esta oferta ya no está disponible',
    claimUnavailableText:
      'Esta oferta ya venció o fue reclamada por otro cliente. Seguirás recibiendo avisos si se libera un nuevo espacio.',
    declineSuccessToast: 'Oferta liberada',
    declineSuccessText:
      'Entendido. Liberamos este espacio para el siguiente cliente en lista de espera.',
    declineInactiveToast: 'Esta oferta ya no está activa',
    startHelpText:
      'Hola. Para recibir avisos automáticos de CupoFlow, abre el enlace de Telegram que aparece al confirmar tu reserva o al unirte a la lista de espera.',
    invalidLinkText:
      'El enlace de vinculación no es válido o expiró. Abre uno nuevo desde tu reserva en CupoFlow.',
    linkConfirmedSubject: 'Telegram conectado',
    linkConfirmedText: (tenantName: string) =>
      `Tu Telegram quedó conectado con ${tenantName}. Te avisaremos por aquí si se libera un cupo para ti o antes de tu cita.`,
  };
}
