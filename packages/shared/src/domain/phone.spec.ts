import { describe, expect, it } from 'vitest';
import { isValidNormalizedPhone, normalizePhoneNumber } from './phone';

describe('phone normalization', () => {
  it('normalizes international formatting variations into the same phone key', () => {
    expect(normalizePhoneNumber(' +58 (412) 555-1234 ')).toBe('+584125551234');
    expect(normalizePhoneNumber('0412-555-1234')).toBe('+584125551234');
    expect(normalizePhoneNumber('0058 412 555.1234')).toBe('+584125551234');
    expect(normalizePhoneNumber('+1 (305) 555-0199')).toBe('+13055550199');
  });

  it('validates normalized phone numbers strictly', () => {
    expect(isValidNormalizedPhone('+584125551234')).toBe(true);
    expect(isValidNormalizedPhone('3001234567')).toBe(true);
    expect(isValidNormalizedPhone('123')).toBe(false);
    expect(isValidNormalizedPhone('abc4125551234')).toBe(false);
  });
});
