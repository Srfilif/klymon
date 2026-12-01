import { SecretCipher } from './secret-cipher';
import { base32Decode, base32Encode, generateTotpSecret, otpauthUrl, totpAt, verifyTotp } from './totp';

// RFC 6238 appendix B, SHA-1 seed "12345678901234567890", truncated to 6 digits.
const RFC_SECRET = base32Encode(Buffer.from('12345678901234567890'));

describe('totp', () => {
  it('matches the RFC 6238 reference vectors', () => {
    expect(totpAt(RFC_SECRET, 59_000)).toBe('287082');
    expect(totpAt(RFC_SECRET, 1_111_111_109_000)).toBe('081804');
    expect(totpAt(RFC_SECRET, 1_234_567_890_000)).toBe('005924');
  });

  it('round-trips base32 and generates 160-bit secrets', () => {
    const secret = generateTotpSecret();
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(base32Encode(base32Decode(secret))).toBe(secret);
    expect(() => base32Decode('not*base32')).toThrow();
  });

  it('accepts one step of clock drift but not more, and rejects malformed codes', () => {
    const now = 1_700_000_000_000;
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, now), now)).toBe(true);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, now - 30_000), now)).toBe(true);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, now - 90_000), now)).toBe(false);
    expect(verifyTotp(RFC_SECRET, '12345', now)).toBe(false);
    expect(verifyTotp(RFC_SECRET, 'abcdef', now)).toBe(false);
  });

  it('builds an otpauth URL authenticator apps can scan', () => {
    const url = otpauthUrl('ABC234', 'steve@example.com');
    expect(url).toBe(
      'otpauth://totp/Klymon%3Asteve%40example.com?secret=ABC234&issuer=Klymon&algorithm=SHA1&digits=6&period=30',
    );
  });
});

describe('SecretCipher', () => {
  const config = { get: (key: string) => (key === 'TOTP_ENC_KEY' ? 'test-key' : undefined), getOrThrow: () => 'jwt' };
  const cipher = new SecretCipher(config as never);

  it('round-trips and never produces the same ciphertext twice', () => {
    const a = cipher.encrypt('JBSWY3DPEHPK3PXP');
    expect(cipher.decrypt(a)).toBe('JBSWY3DPEHPK3PXP');
    expect(cipher.encrypt('JBSWY3DPEHPK3PXP')).not.toBe(a);
  });

  it('rejects tampered payloads', () => {
    const raw = Buffer.from(cipher.encrypt('secret'), 'base64');
    raw[raw.length - 1] = raw[raw.length - 1]! ^ 1;
    expect(() => cipher.decrypt(raw.toString('base64'))).toThrow();
  });
});
