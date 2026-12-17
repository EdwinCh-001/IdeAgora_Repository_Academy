import { Injectable, Logger } from '@nestjs/common';
import {
  NonRetryableMessageError,
  OnOutboxMessage,
  type OutboxHandlerContext,
} from '@nestjs/outbox';
import { EmailDeliveryError } from './email-delivery.error.js';
import {
  EMAIL_OUTBOX_TOPIC,
  type EncryptedEmailOutboxPayload,
} from './email-outbox-message.js';
import { EmailOutboxPayloadCrypto } from './email-outbox-payload-crypto.js';
import { SmtpVerificationEmailSender } from '../authentication/infraestructure/smtp-verification-email.sender.js';

@Injectable()
export class EmailOutboxHandler {
  private readonly logger = new Logger(EmailOutboxHandler.name);

  constructor(
    private readonly payloadCrypto: EmailOutboxPayloadCrypto,
    private readonly emailSender: SmtpVerificationEmailSender,
  ) {}

  @OnOutboxMessage(EMAIL_OUTBOX_TOPIC, {
    consumer: 'ideagora-transactional-email',
  })
  async send(
    payload: EncryptedEmailOutboxPayload,
    context: OutboxHandlerContext,
  ): Promise<void> {
    const message = this.payloadCrypto.decrypt(payload);
    try {
      await this.emailSender.deliver(message);
    } catch (error) {
      this.logger.warn(
        `Falló el envío ${message.kind} del outbox ${context.message.id} (intento ${context.attempt}).`,
      );
      if (
        error instanceof EmailDeliveryError &&
        error.responseCode !== undefined &&
        error.responseCode >= 500
      ) {
        throw new NonRetryableMessageError(error.message);
      }
      throw error;
    }
  }
}
