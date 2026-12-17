import { Module } from '@nestjs/common';
import { EmailOutboxHandler } from './email-outbox.handler.js';
import { EmailOutboxPayloadCrypto } from './email-outbox-payload-crypto.js';
import { EmailOutboxService } from './email-outbox.service.js';
import { SmtpVerificationEmailSender } from '../authentication/infraestructure/smtp-verification-email.sender.js';

@Module({
  providers: [
    EmailOutboxHandler,
    EmailOutboxPayloadCrypto,
    EmailOutboxService,
    SmtpVerificationEmailSender,
  ],
  exports: [EmailOutboxService],
})
export class EmailModule {}
