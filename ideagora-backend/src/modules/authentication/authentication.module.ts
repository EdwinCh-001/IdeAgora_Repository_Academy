import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { EmailModule } from '../email/email.module.js';
import {
  AUTHENTICATION_REPOSITORY,
} from './domain/authentication-repository.js';
import { PASSWORD_HASHER } from '../../common/security/password-hasher.js';
import { ForgotPasswordUseCase } from './application/forgot-password.use-case.js';
import { ResetPasswordUseCase } from './application/reset-password.use-case.js';
import { GetRegistrationOptionsUseCase } from './application/get-registration-options.use-case.js';
import { LoginUserUseCase } from './application/login-user.use-case.js';
import { LogoutSessionUseCase } from './application/logout-session.use-case.js';
import { RefreshSessionUseCase } from './application/refresh-session.use-case.js';
import { RegisterUserUseCase } from './application/register-user.use-case.js';
import { ResendVerificationEmailUseCase } from './application/resend-verification-email.use-case.js';
import { VerifyEmailUseCase } from './application/verify-email.use-case.js';
import { AcceptAdminInvitationUseCase } from './application/accept-admin-invitation.use-case.js';
import { IsEmailRegisteredUseCase } from './application/is-email-registered.use-case.js';
import { BcryptPasswordHasher } from './infrastructure/bcrypt-password-hasher.js';
import { PrismaAuthenticationRepository } from './infrastructure/prisma-authentication.repository.js';
import { AuthenticationController } from './presentation/authentication.controller.js';

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.getOrThrow<string>('JWT_SECRET');
        if (Buffer.byteLength(secret, 'utf8') < 32) {
          throw new Error('JWT_SECRET debe tener al menos 32 bytes.');
        }
        return {
          secret,
          signOptions: { expiresIn: '15m' },
        };
      },
    }),
  ],
  controllers: [AuthenticationController],
  providers: [
    LoginUserUseCase,
    RefreshSessionUseCase,
    LogoutSessionUseCase,
    GetRegistrationOptionsUseCase,
    RegisterUserUseCase,
    ResendVerificationEmailUseCase,
    VerifyEmailUseCase,
    AcceptAdminInvitationUseCase,
    IsEmailRegisteredUseCase,
    ForgotPasswordUseCase,
    ResetPasswordUseCase,
    {
      provide: AUTHENTICATION_REPOSITORY,
      useClass: PrismaAuthenticationRepository,
    },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
  ],
  exports: [
    JwtModule,
    EmailModule,
    AUTHENTICATION_REPOSITORY,
    PASSWORD_HASHER,
    IsEmailRegisteredUseCase,
  ],
})
export class AuthenticationModule {}
