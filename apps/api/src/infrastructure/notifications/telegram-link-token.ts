import { createHmac, timingSafeEqual } from 'node:crypto';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidToCompactBase64Url(uuid: string): string {
  const hex = uuid.replace(/-/g, '');
  return Buffer.from(hex, 'hex').toString('base64url');
}

function compactBase64UrlToUuid(encoded: string): string | null {
  try {
    const buf = Buffer.from(encoded, 'base64url');
    if (buf.length !== 16) {
      return null;
    }
    const hex = buf.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  } catch {
    return null;
  }
}

function signCustomerId(customerId: string, secret: string): string {
  return createHmac('sha256', secret).update(customerId).digest().subarray(0, 12).toString('base64url');
}

/**
 * Produces a 38-char URL-safe Telegram /start payload bound to a customer ID.
 */
export function createTelegramLinkToken(customerId: string, secret: string): string {
  if (!UUID_REGEX.test(customerId)) {
    throw new Error('Invalid customer ID for Telegram deep link');
  }
  const encodedId = uuidToCompactBase64Url(customerId);
  const signature = signCustomerId(customerId, secret);
  return `${encodedId}${signature}`;
}

export function verifyTelegramLinkToken(token: string, secret: string): string | null {
  if (token.length !== 38) {
    return null;
  }
  const encodedId = token.slice(0, 22);
  const providedSig = token.slice(22);
  const customerId = compactBase64UrlToUuid(encodedId);
  if (!customerId) {
    return null;
  }

  const expectedSig = signCustomerId(customerId, secret);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  return timingSafeEqual(providedBuf, expectedBuf) ? customerId : null;
}

export function buildTelegramConnectUrl(
  botUsername: string | undefined,
  customerId: string,
  secret: string,
): string | null {
  if (!botUsername) {
    return null;
  }
  const cleanHandle = botUsername.trim().replace(/^@/, '');
  if (!cleanHandle) {
    return null;
  }
  const token = createTelegramLinkToken(customerId, secret);
  return `https://t.me/${encodeURIComponent(cleanHandle)}?start=${token}`;
}
