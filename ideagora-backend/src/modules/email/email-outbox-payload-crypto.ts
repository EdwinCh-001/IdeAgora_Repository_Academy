import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';
import type {
  EmailOutboxMessage,
  EncryptedEmailOutboxPayload,
} from './email-outbox-message.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.getPrototypeOf(value) === Object.prototype
  );
}

function isEmailOutboxMessage(value: unknown): value is EmailOutboxMessage {
  if (!isRecord(value)) {
    return false;
  }
  const message = value;
  if (
    typeof message.email !== 'string' ||
    typeof message.firstName !== 'string'
  ) {
    return false;
  }

  switch (message.kind) {
    case 'verification':
    case 'password-reset':
      return typeof message.token === 'string';
    case 'admin-invitation':
      return (
        typeof message.token === 'string' &&
        typeof message.universityName === 'string'
      );
    case 'user-status':
      return (
        (message.status === 'ACTIVE' || message.status === 'SUSPENDED') &&
        typeof message.reason === 'string' &&
        (message.endsAt === null || typeof message.endsAt === 'string') &&
        typeof message.actorName === 'string'
      );
    default:
      return false;
  }
}

@Injectable()
export class EmailOutboxPayloadCrypto {
  private readonly key: Buffer;

  constructor(config: ConfigService) {
    const key = config.getOrThrow<string>('EMAIL_OUTBOX_ENCRYPTION_KEY');
    if (!/^[a-f0-9]{64}$/i.test(key)) {
      throw new Error(
        'EMAIL_OUTBOX_ENCRYPTION_KEY debe ser una clave hexadecimal de 32 bytes.',
      );
    }
    this.key = Buffer.from(key, 'hex');
  }

  encrypt(message: EmailOutboxMessage): EncryptedEmailOutboxPayload {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key, iv);
    const ciphertext = Buffer.concat([
      cipher.update(JSON.stringify(message), 'utf8'),
      cipher.final(),
    ]);

    return {
      version: 1,
      kind: message.kind,
      iv: iv.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    };
  }

  decrypt(payload: EncryptedEmailOutboxPayload): EmailOutboxMessage {
    if (payload.version !== 1) {
      throw new Error('Versión de mensaje de correo no compatible.');
    }

    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.key,
      Buffer.from(payload.iv, 'base64'),
    );
    decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(payload.ciphertext, 'base64')),
      decipher.final(),
    ]).toString('utf8');
    const message: unknown = JSON.parse(plaintext);

    if (!isEmailOutboxMessage(message) || message.kind !== payload.kind) {
      throw new Error('El tipo del mensaje de correo no coincide.');
    }
    return message;
  }
}
