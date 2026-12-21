import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { EmailOutboxService } from '../../email/email-outbox.service.js';
import { PrismaAuthenticationRepository } from './prisma-authentication.repository.js';

function createRepository() {
  const campusId = 'campus-id';
  const findDomain = vi.fn().mockResolvedValue({
    university_id: 'university-id',
    campus_id: campusId,
    universities: {
      id: 'university-id',
      name: 'Universidad de prueba',
    },
  });
  const findFaculties = vi.fn().mockResolvedValue([]);
  const findInterests = vi.fn().mockResolvedValue([]);
  const findFaculty = vi.fn().mockResolvedValue({ id: 'faculty-id' });
  const prisma = {
    university_domains: { findFirst: findDomain },
    faculties: { findMany: findFaculties, findFirst: findFaculty },
    interest_catalog: { findMany: findInterests },
  } as unknown as PrismaService;
  const emailOutbox = {
    enqueue: vi.fn().mockResolvedValue(undefined),
    notify: vi.fn(),
  } as unknown as EmailOutboxService;

  return {
    repository: new PrismaAuthenticationRepository(prisma, emailOutbox),
    campusId,
    findFaculties,
    findFaculty,
  };
}

describe('PrismaAuthenticationRepository academic campus scope', () => {
  it('only offers university-wide and assigned-campus faculties during registration', async () => {
    const { repository, campusId, findFaculties } = createRepository();

    const options = await repository.getRegistrationOptions(
      'campus.university.edu',
    );

    expect(options?.campusId).toBe(campusId);
    expect(findFaculties).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          university_id: 'university-id',
          OR: [{ campus_id: null }, { campus_id: campusId }],
        }),
      }),
    );
  });

  it('rejects selecting a faculty from another campus during registration', async () => {
    const { repository, campusId, findFaculty } = createRepository();

    await repository.facultyAndCareerBelongToUniversity(
      'faculty-id',
      'career-id',
      'university-id',
      campusId,
    );

    expect(findFaculty).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: [{ campus_id: null }, { campus_id: campusId }],
        }),
      }),
    );
  });
});

describe('PrismaAuthenticationRepository registration email outbox', () => {
  it('commits the verification event with the pending user while storing only the token hash', async () => {
    const transaction = {
      users: {
        create: vi.fn().mockResolvedValue({ id: 'user-id' }),
      },
      verification_tokens: {
        create: vi.fn().mockResolvedValue({}),
      },
    };
    const prisma = {
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => Promise<void>) =>
          callback(transaction),
      ),
    } as unknown as PrismaService;
    const emailOutbox = {
      enqueue: vi.fn().mockResolvedValue(undefined),
      notify: vi.fn(),
    };
    const repository = new PrismaAuthenticationRepository(
      prisma,
      emailOutbox as unknown as EmailOutboxService,
    );
    const verificationToken = 'raw-verification-token';

    await repository.createPendingUser({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@universidad.edu.ec',
      passwordHash: 'password-hash',
      universityId: 'university-id',
      campusId: null,
      facultyId: 'faculty-id',
      careerId: 'career-id',
      interestIds: [],
      verificationTokenHash: 'hashed-verification-token',
      verificationToken,
      verificationExpiresAt: new Date('2027-01-01T00:00:00.000Z'),
    });

    expect(transaction.verification_tokens.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        token_hash: 'hashed-verification-token',
      }),
    });
    expect(
      transaction.verification_tokens.create.mock.calls[0][0].data,
    ).not.toHaveProperty('token');
    expect(emailOutbox.enqueue).toHaveBeenCalledWith(
      transaction,
      expect.objectContaining({
        kind: 'verification',
        email: 'ada@universidad.edu.ec',
        token: verificationToken,
      }),
      'user-id',
    );
    expect(emailOutbox.notify).toHaveBeenCalledOnce();
  });
});
