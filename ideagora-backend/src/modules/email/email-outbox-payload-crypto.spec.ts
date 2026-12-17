import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import { EmailOutboxPayloadCrypto } from './email-outbox-payload-crypto.js';

const encryptionKey = '1'.repeat(64);

function createCrypto(key = encryptionKey): EmailOutboxPayloadCrypto {
  const config = {
    getOrThrow: vi.fn().mockReturnValue(key),
  } as unknown as ConfigService;
  return new EmailOutboxPayloadCrypto(config);
}

describe('EmailOutboxPayloadCrypto', () => {
  it('encrypts tokens and recipient details and restores the original email job', () => {
    const crypto = createCrypto();
    const message = {
      kind: 'verification' as const,
      email: 'ana@universidad.edu.ec',
      firstName: 'Ana',
      token: 'verification-token',
    };

    const encrypted = crypto.encrypt(message);

    expect(JSON.stringify(encrypted)).not.toContain(message.email);
    expect(JSON.stringify(encrypted)).not.toContain(message.token);
    expect(crypto.decrypt(encrypted)).toEqual(message);
  });

  it('rejects altered ciphertext and invalid encryption keys', () => {
    const crypto = createCrypto();
    const encrypted = crypto.encrypt({
      kind: 'password-reset',
      email: 'ana@universidad.edu.ec',
      firstName: 'Ana',
      token: 'reset-token',
    });

    expect(() =>
      crypto.decrypt({ ...encrypted, authTag: 'AAAAAAAAAAAAAAAAAAAAAA==' }),
    ).toThrow();
    expect(() => createCrypto('too-short')).toThrow(
      'EMAIL_OUTBOX_ENCRYPTION_KEY',
    );
  });
});
