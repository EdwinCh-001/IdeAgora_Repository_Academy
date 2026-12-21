import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import {
  AUTHENTICATION_REPOSITORY,
  type AuthenticationRepository,
} from '../domain/authentication-repository.js';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../../common/security/password-hasher.js';

const STRONG_PASSWORD = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,72}$/;

@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly repository: AuthenticationRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(token: string, password: string): Promise<{ message: string }> {
    if (
      !STRONG_PASSWORD.test(password) ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      throw new BadRequestException(
        'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número, y no superar 72 bytes.',
      );
    }

    const tokenHash = createHash('sha256').update(token).digest('hex');
    const record = await this.repository.findPasswordResetToken(tokenHash);
    const now = new Date();
    if (
      !record ||
      record.usedAt ||
      record.expiresAt <= now ||
      record.userStatus !== 'ACTIVE'
    ) {
      throw new BadRequestException(
        'El enlace para restablecer la contraseña no es válido o expiró.',
      );
    }

    const passwordHash = await this.passwordHasher.hash(password);
    const consumed = await this.repository.consumePasswordResetToken({
      tokenId: record.id,
      userId: record.userId,
      passwordHash,
      now,
    });
    if (!consumed) {
      throw new BadRequestException(
        'El enlace para restablecer la contraseña no es válido o expiró.',
      );
    }

    return {
      message:
        'Tu contraseña se actualizó correctamente. Inicia sesión con tu nueva contraseña.',
    };
  }
}
