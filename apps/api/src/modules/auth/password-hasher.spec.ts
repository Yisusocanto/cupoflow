import { hashOpaqueToken, hashPassword, verifyPassword } from './password-hasher';

describe('password-hasher', () => {
  it('hashes and verifies passwords with salted scrypt', async () => {
    const hash = await hashPassword('CupoFlow2026!');
    expect(hash).toContain(':');
    await expect(verifyPassword('CupoFlow2026!', hash)).resolves.toBe(true);
    await expect(verifyPassword('WrongPassword!', hash)).resolves.toBe(false);
  });

  it('rejects malformed stored password hashes', async () => {
    await expect(verifyPassword('CupoFlow2026!', 'invalid-hash')).resolves.toBe(false);
  });

  it('hashes opaque tokens deterministically with SHA-256', () => {
    const first = hashOpaqueToken('token-123');
    const second = hashOpaqueToken('token-123');
    const other = hashOpaqueToken('token-456');

    expect(first).toHaveLength(64);
    expect(first).toBe(second);
    expect(first).not.toBe(other);
  });
});
