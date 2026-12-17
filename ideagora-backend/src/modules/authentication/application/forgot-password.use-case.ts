import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import {
  AUTHENTICATION_REPOSITORY,
  type AuthenticationRepository,
} from '../domain/authentication-repository.js';

const TOKEN_TTL_MS = 30 * 60 * 1000;

export const genericPasswordResetResponse = {
  message:
    'Si el correo corresponde a una cuenta activa, recibirás un enlace para restablecer tu contraseña. El enlace vence en 30 minutos.',
};

@Injectable()
export class ForgotPasswordUseCase {
  private readonly logger = new Logger(ForgotPasswordUseCase.name);

  constructor(
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly repository: AuthenticationRepository,
  ) {}

  async execute(email: string): Promise<typeof genericPasswordResetResponse> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.repository.findActiveUserForPasswordReset(
      normalizedEmail,
    );
    if (!user) {
      return genericPasswordResetResponse;
    }

    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    try {
      await this.repository.issuePasswordResetToken({
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
        email: user.email,
        firstName: user.firstName,
        token,
      });
    } catch {
      this.logger.error(
        'No se pudo encolar el correo de recuperación de contraseña.',
      );
    }

    return genericPasswordResetResponse;
  }
}
