import { Injectable } from '@nestjs/common';
import { Outbox } from '@nestjs/outbox';
import type { Prisma } from '../../../generated/prisma/client.js';
import {
  EMAIL_OUTBOX_TOPIC,
  type EmailOutboxMessage,
} from './email-outbox-message.js';
import { EmailOutboxPayloadCrypto } from './email-outbox-payload-crypto.js';

@Injectable()
export class EmailOutboxService {
  constructor(
    private readonly outbox: Outbox<Prisma.TransactionClient>,
    private readonly payloadCrypto: EmailOutboxPayloadCrypto,
  ) {}

  async enqueue(
    transaction: Prisma.TransactionClient,
    message: EmailOutboxMessage,
    orderingKey: string,
  ): Promise<void> {
    await this.outbox.add(transaction, {
      topic: EMAIL_OUTBOX_TOPIC,
      payload: this.payloadCrypto.encrypt(message),
      key: orderingKey,
    });
  }

  notify(): void {
    this.outbox.notify();
  }
}
