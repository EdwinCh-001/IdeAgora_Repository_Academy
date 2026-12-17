import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import {
  AUTHENTICATION_REPOSITORY,
  type AuthenticationRepository,
} from '../domain/authentication-repository.js';

const genericResponse = {
  message:
    'Si existe una cuenta pendiente para ese correo, recibirás un nuevo enlace de verificación.',
};

@Injectable()
export class ResendVerificationEmailUseCase {
  private readonly logger = new Logger(ResendVerificationEmailUseCase.name);

  constructor(
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly authenticationRepository: AuthenticationRepository,
  ) {}

  async execute(email: string): Promise<typeof genericResponse> {
    const pendingUser =
      await this.authenticationRepository.findPendingUser(
        email.trim().toLowerCase(),
      );
    if (!pendingUser) {
      return genericResponse;
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    try {
      await this.authenticationRepository.issueVerificationToken({
        userId: pendingUser.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        email: email.trim().toLowerCase(),
        firstName: pendingUser.firstName,
        token,
      });
    } catch {
      this.logger.error('No se pudo encolar el correo de verificación.');
    }

    return genericResponse;
  }
}
