export type EmailOutboxMessage =
  | {
      kind: 'verification';
      email: string;
      firstName: string;
      token: string;
    }
  | {
      kind: 'password-reset';
      email: string;
      firstName: string;
      token: string;
    }
  | {
      kind: 'admin-invitation';
      email: string;
      firstName: string;
      universityName: string;
      token: string;
    }
  | {
      kind: 'user-status';
      email: string;
      firstName: string;
      status: 'ACTIVE' | 'SUSPENDED';
      reason: string;
      endsAt: string | null;
      actorName: string;
    };

export interface EncryptedEmailOutboxPayload {
  version: 1;
  kind: EmailOutboxMessage['kind'];
  iv: string;
  authTag: string;
  ciphertext: string;
}

export const EMAIL_OUTBOX_TOPIC = 'ideagora.email.send';
