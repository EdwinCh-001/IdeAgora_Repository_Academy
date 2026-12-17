import { describe, expect, it, vi } from 'vitest';
import { ForgotPasswordUseCase } from './forgot-password.use-case.js';
import type { AuthenticationRepository } from '../domain/authentication-repository.js';

function repositoryMock(
  overrides: Partial<AuthenticationRepository> = {},
): AuthenticationRepository {
  return {
    findActiveUserForPasswordReset: vi.fn(),
    issuePasswordResetToken: vi.fn(),
    ...overrides,
  } as unknown as AuthenticationRepository;
}

describe('ForgotPasswordUseCase', () => {
  it('returns the generic response without storing a token for unknown emails', async () => {
    const issuePasswordResetToken = vi.fn();
    const repository = repositoryMock({
      findActiveUserForPasswordReset: vi.fn().mockResolvedValue(null),
      issuePasswordResetToken,
    });
    const useCase = new ForgotPasswordUseCase(repository);

    const result = await useCase.execute('unknown@universidad.edu.ec');

    expect(result.message).toContain('recibirás un enlace');
    expect(issuePasswordResetToken).not.toHaveBeenCalled();
  });

  it('stores a hashed single-use token and queues the email atomically', async () => {
    const findActiveUserForPasswordReset = vi.fn().mockResolvedValue({
      id: 'user-1',
      email: 'ana@universidad.edu.ec',
      firstName: 'Ana',
    });
    const issuePasswordResetToken = vi.fn().mockResolvedValue(undefined);
    const repository = repositoryMock({
      findActiveUserForPasswordReset,
      issuePasswordResetToken,
    });
    const useCase = new ForgotPasswordUseCase(repository);

    await useCase.execute('  ANA@universidad.edu.ec ');

    expect(findActiveUserForPasswordReset).toHaveBeenCalledWith(
      'ana@universidad.edu.ec',
    );
    const input = issuePasswordResetToken.mock.calls[0][0];
    expect(input.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(input.expiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(input).toMatchObject({
      email: 'ana@universidad.edu.ec',
      firstName: 'Ana',
      token: expect.stringMatching(/^[a-f0-9]{64}$/),
    });
    expect(input.tokenHash).not.toBe(input.token);
  });

  it('expires reset tokens exactly 30 minutes after issuance', async () => {
    const now = new Date('2026-12-07T12:00:00.000Z');
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const issuePasswordResetToken = vi.fn().mockResolvedValue(undefined);
    const repository = repositoryMock({
      findActiveUserForPasswordReset: vi.fn().mockResolvedValue({
        id: 'user-1',
        email: 'ana@universidad.edu.ec',
        firstName: 'Ana',
      }),
      issuePasswordResetToken,
    });
    const useCase = new ForgotPasswordUseCase(repository);

    try {
      await useCase.execute('ana@universidad.edu.ec');
      expect(issuePasswordResetToken.mock.calls[0][0].expiresAt).toEqual(
        new Date(now.getTime() + 30 * 60 * 1000),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the generic response when a reset email cannot be queued', async () => {
    const repository = repositoryMock({
      findActiveUserForPasswordReset: vi.fn().mockResolvedValue({
        id: 'user-1',
        email: 'ana@universidad.edu.ec',
        firstName: 'Ana',
      }),
      issuePasswordResetToken: vi.fn().mockRejectedValue(new Error('DB error')),
    });
    const useCase = new ForgotPasswordUseCase(repository);

    await expect(useCase.execute('ana@universidad.edu.ec')).resolves.toEqual(
      expect.objectContaining({ message: expect.any(String) }),
    );
  });
});
