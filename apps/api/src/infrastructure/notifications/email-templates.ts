import type { AppLocale } from '@cupoflow/shared';
import {
  getAppointmentReminderMessages,
  getBookingConfirmationMessages,
  getEmailShellStrings,
  getPasswordResetMessages,
  getWaitlistOfferMessages,
} from './i18n/notification-messages';

export interface EmailDetailRow {
  label: string;
  value: string;
}

interface EmailShellParams {
  locale: AppLocale;
  preheader: string;
  accentColor: string;
  badgeLabel: string;
  tenantName: string;
  heading: string;
  greeting: string;
  paragraphs: string[];
  details?: EmailDetailRow[];
  ctaLabel: string;
  ctaUrl: string;
  footnote?: string;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderDetailsRows(details: EmailDetailRow[]): string {
  const rows = details
    .map(
      (item, index) => `<tr>
        <td style="padding:10px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:#857E74;border-top:${index === 0 ? 'none' : '1px solid #E2DFD8'};width:38%;vertical-align:top;">${escapeHtml(item.label)}</td>
        <td style="padding:10px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#161412;border-top:${index === 0 ? 'none' : '1px solid #E2DFD8'};vertical-align:top;">${escapeHtml(item.value)}</td>
      </tr>`,
    )
    .join('');

  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:20px 0 0 0;background-color:#F4F2EC;border:1px solid #E2DFD8;border-radius:12px;border-collapse:separate;">${rows}</table>`;
}

function renderEmailShell(params: EmailShellParams): string {
  const shell = getEmailShellStrings(params.locale);
  const safePreheader = escapeHtml(params.preheader);
  const safeTenantName = escapeHtml(params.tenantName);
  const safeBadge = escapeHtml(params.badgeLabel);
  const safeHeading = escapeHtml(params.heading);
  const safeGreeting = escapeHtml(params.greeting);
  const safeCtaLabel = escapeHtml(params.ctaLabel);
  const safeCtaUrl = escapeHtml(params.ctaUrl);
  const paragraphsHtml = params.paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:12px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.58;color:#59534B;">${escapeHtml(paragraph)}</p>`,
    )
    .join('');
  const detailsHtml =
    params.details && params.details.length > 0 ? renderDetailsRows(params.details) : '';
  const footnoteHtml = params.footnote
    ? `<p style="margin:20px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#857E74;">${escapeHtml(params.footnote)}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="${params.locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#ECEAE5;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${safePreheader}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#ECEAE5;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;background-color:#FCFBF8;border:1px solid #E2DFD8;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="height:4px;line-height:4px;font-size:4px;background-color:${params.accentColor};">&nbsp;</td>
          </tr>
          <tr>
            <td style="background-color:#141311;padding:24px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#F4F1EA;">${safeTenantName}</td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;border:1px solid ${params.accentColor};font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#F4F1EA;">${safeBadge}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 28px 28px 28px;">
              <h1 style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;font-weight:700;letter-spacing:-0.02em;line-height:1.28;color:#161412;">${safeHeading}</h1>
              <p style="margin:16px 0 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.58;color:#161412;">${safeGreeting}</p>
              ${paragraphsHtml}
              ${detailsHtml}
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 0 0;">
                <tr>
                  <td align="center" style="border-radius:999px;background-color:${params.accentColor};">
                    <a href="${safeCtaUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:13px 26px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px;">${safeCtaLabel}</a>
                  </td>
                </tr>
              </table>
              <p style="margin:20px 0 0 0;padding-top:16px;border-top:1px dashed #D5D1C8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#857E74;">${escapeHtml(shell.fallbackInstructions)}<br /><a href="${safeCtaUrl}" style="color:${params.accentColor};word-break:break-all;text-decoration:underline;">${safeCtaUrl}</a></p>
              ${footnoteHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background-color:#F4F2EC;border-top:1px solid #E2DFD8;font-family:'Courier New',Courier,monospace;font-size:11px;color:#857E74;">
              ${escapeHtml(shell.sentVia)} · <a href="${shell.homeUrl}" style="color:#59534B;text-decoration:none;">cupoflow.tech</a> · <a href="${shell.registerUrl}" style="color:#1D5BF5;text-decoration:none;">${escapeHtml(shell.ctaPromo)}</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderPasswordResetEmail(params: {
  locale?: AppLocale;
  fullName: string;
  tenantName: string;
  resetUrl: string;
  ttlMinutes: number;
}): string {
  const locale = params.locale ?? 'es';
  const msg = getPasswordResetMessages(locale, params);
  return renderEmailShell({
    locale,
    preheader: msg.preheader,
    accentColor: '#1D5BF5',
    badgeLabel: msg.badgeLabel,
    tenantName: params.tenantName,
    heading: msg.heading,
    greeting: msg.greeting,
    paragraphs: msg.paragraphs,
    ctaLabel: msg.ctaLabel,
    ctaUrl: params.resetUrl,
    footnote: msg.footnote,
  });
}

export function renderBookingConfirmationEmail(params: {
  locale?: AppLocale;
  customerName: string;
  tenantName: string;
  serviceName: string;
  specialistName: string;
  localTime: string;
  durationMinutes: number;
  priceLabel: string;
  manageUrl: string;
}): string {
  const locale = params.locale ?? 'es';
  const msg = getBookingConfirmationMessages(locale, params);
  return renderEmailShell({
    locale,
    preheader: msg.preheader,
    accentColor: '#0D8A62',
    badgeLabel: msg.badgeLabel,
    tenantName: params.tenantName,
    heading: msg.heading,
    greeting: msg.greeting,
    paragraphs: msg.paragraphs,
    details: msg.details,
    ctaLabel: msg.ctaLabel,
    ctaUrl: params.manageUrl,
    footnote: msg.footnote,
  });
}

export function renderAppointmentReminderEmail(params: {
  locale?: AppLocale;
  customerName: string;
  tenantName: string;
  serviceName: string;
  specialistName: string;
  localTime: string;
  stage: '24h' | '3h';
  manageUrl: string;
}): string {
  const locale = params.locale ?? 'es';
  const msg = getAppointmentReminderMessages(locale, params);
  return renderEmailShell({
    locale,
    preheader: msg.preheader,
    accentColor: '#1D5BF5',
    badgeLabel: msg.badgeLabel,
    tenantName: params.tenantName,
    heading: msg.heading,
    greeting: msg.greeting,
    paragraphs: msg.paragraphs,
    details: msg.details,
    ctaLabel: msg.ctaLabel,
    ctaUrl: params.manageUrl,
  });
}

export function renderWaitlistOfferEmail(params: {
  locale?: AppLocale;
  customerName: string;
  tenantName: string;
  serviceName: string;
  specialistName: string;
  localTime: string;
  ttlMinutes: number;
  claimUrl: string;
}): string {
  const locale = params.locale ?? 'es';
  const msg = getWaitlistOfferMessages(locale, params);
  return renderEmailShell({
    locale,
    preheader: msg.preheader,
    accentColor: '#E85D1F',
    badgeLabel: msg.badgeLabel,
    tenantName: params.tenantName,
    heading: msg.heading,
    greeting: msg.greeting,
    paragraphs: msg.paragraphs,
    details: msg.details,
    ctaLabel: msg.ctaLabel,
    ctaUrl: params.claimUrl,
    footnote: msg.footnote,
  });
}
