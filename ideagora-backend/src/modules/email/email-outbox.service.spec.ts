import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../../../generated/prisma/client.js';
import { Outbox } from '@nestjs/outbox';
import { EmailOutboxService } from './email-outbox.service.js';
import { EmailOutboxPayloadCrypto } from './email-outbox-payload-crypto.js';

describe('EmailOutboxService', () => {
  it('stores an encrypted email event in the caller transaction and notifies after commit', async () => {
    const key = '2'.repeat(64);
    const crypto = new EmailOutboxPayloadCrypto({
      getOrThrow: vi.fn().mockReturnValue(key),
    } as unknown as ConfigService);
    const add = vi.fn().mockResolvedValue(undefined);
    const notify = vi.fn();
    const outbox = { add, notify } as unknown as Outbox<Prisma.TransactionClient>;
    const service = new EmailOutboxService(outbox, crypto);
    const transaction = {} as Prisma.TransactionClient;
    const message = {
      kind: 'password-reset' as const,
      email: 'ana@universidad.edu.ec',
      firstName: 'Ana',
      token: 'secret-reset-token',
    };

    await service.enqueue(transaction, message, 'user-1');
    service.notify();

    expect(add).toHaveBeenCalledWith(
      transaction,
      expect.objectContaining({
        topic: 'ideagora.email.send',
        key: 'user-1',
      }),
    );
    const payload = add.mock.calls[0][1].payload;
    expect(JSON.stringify(payload)).not.toContain(message.email);
    expect(JSON.stringify(payload)).not.toContain(message.token);
    expect(notify).toHaveBeenCalledOnce();
  });
});
