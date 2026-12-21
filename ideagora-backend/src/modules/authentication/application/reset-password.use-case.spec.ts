import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ResetPasswordUseCase } from './reset-password.use-case.js';
import type {
  AuthenticationRepository,
  PasswordResetTokenRecord,
} from '../domain/authentication-repository.js';
import type { PasswordHasher } from '../../../common/security/password-hasher.js';

function tokenRecord(
  overrides: Partial<PasswordResetTokenRecord> = {},
): PasswordResetTokenRecord {
  return {
    id: 'token-1',
    userId: 'user-1',
    email: 'ana@universidad.edu.ec',
    firstName: 'Ana',
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    usedAt: null,
    userStatus: 'ACTIVE',
    ...overrides,
  };
}

function build(record: PasswordResetTokenRecord | null) {
  const findPasswordResetToken = vi.fn().mockResolvedValue(record);
  const consumePasswordResetToken = vi.fn().mockResolvedValue(true);
  const repository = {
    findPasswordResetToken,
    consumePasswordResetToken,
  } as unknown as AuthenticationRepository;
  const hash = vi.fn().mockResolvedValue('new-hash');
  const hasher: PasswordHasher = {
    hash,
    compare: vi.fn(),
  };
  return {
    findPasswordResetToken,
    consumePasswordResetToken,
    hash,
    useCase: new ResetPasswordUseCase(repository, hasher),
  };
}

describe('ResetPasswordUseCase', () => {
  it('rejects weak passwords before touching the token', async () => {
    const { findPasswordResetToken, useCase } = build(tokenRecord());

    await expect(useCase.execute('a'.repeat(64), 'weak')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(findPasswordResetToken).not.toHaveBeenCalled();
  });

  it('rejects passwords that exceed bcrypt’s UTF-8 byte limit', async () => {
    const { findPasswordResetToken, useCase } = build(tokenRecord());

    await expect(
      useCase.execute('a'.repeat(64), `${'é'.repeat(40)}A1a`),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findPasswordResetToken).not.toHaveBeenCalled();
  });

  it('rejects an expired token', async () => {
    const { useCase } = build(
      tokenRecord({ expiresAt: new Date(Date.now() - 1000) }),
    );

    await expect(
      useCase.execute('a'.repeat(64), 'Password123'),
    ).rejects.toThrow(/no es válido o expiró/);
  });

  it('rejects a token that was already used', async () => {
    const { useCase } = build(tokenRecord({ usedAt: new Date() }));

    await expect(
      useCase.execute('a'.repeat(64), 'Password123'),
    ).rejects.toThrow(/no es válido o expiró/);
  });

  it('rejects tokens belonging to non-active accounts', async () => {
    const { useCase } = build(tokenRecord({ userStatus: 'SUSPENDED' }));

    await expect(
      useCase.execute('a'.repeat(64), 'Password123'),
    ).rejects.toThrow(/no es válido o expiró/);
  });

  it('hashes the password and consumes the token exactly once', async () => {
    const { hash, consumePasswordResetToken, useCase } = build(tokenRecord());

    const result = await useCase.execute('b'.repeat(64), 'Password123');

    expect(hash).toHaveBeenCalledWith('Password123');
    expect(consumePasswordResetToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenId: 'token-1',
        userId: 'user-1',
        passwordHash: 'new-hash',
      }),
    );
    expect(result.message).toContain('actualizó correctamente');
  });

  it('rejects when another request consumed the token concurrently', async () => {
    const { consumePasswordResetToken, useCase } = build(tokenRecord());
    consumePasswordResetToken.mockResolvedValue(false);

    await expect(
      useCase.execute('c'.repeat(64), 'Password123'),
    ).rejects.toThrow(/no es válido o expiró/);
  });
});
