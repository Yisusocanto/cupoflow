const STRIP_PHONE_CHARS_REGEX = /[\s\-().]+/g;
const VENEZUELAN_LOCAL_REGEX = /^0(2|4)\d{9}$/;
const NORMALIZED_PHONE_REGEX = /^\+?[0-9]{7,15}$/;

/**
 * Normalizes user-entered phone strings so minor formatting differences do not
 * create duplicate customer records for the same tenant.
 */
export function normalizePhoneNumber(raw: string): string {
  let cleaned = raw.trim().replace(STRIP_PHONE_CHARS_REGEX, '');
  if (cleaned.startsWith('00')) {
    cleaned = `+${cleaned.slice(2)}`;
  }
  if (VENEZUELAN_LOCAL_REGEX.test(cleaned)) {
    cleaned = `+58${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function isValidNormalizedPhone(value: string): boolean {
  return NORMALIZED_PHONE_REGEX.test(value);
}
