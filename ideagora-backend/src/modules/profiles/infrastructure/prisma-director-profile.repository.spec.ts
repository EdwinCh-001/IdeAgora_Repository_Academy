import type { PrismaService } from '../../../prisma/prisma.service.js';
import { PrismaDirectorProfileRepository } from './prisma-director-profile.repository.js';

function createRepository(administrator: {
  university_id: string
  campus_id: string | null
  campuses: { university_id: string } | null
}) {
  const findMany = vi.fn().mockResolvedValue([])
  const prisma = {
    users: { findFirst: vi.fn().mockResolvedValue(administrator) },
    director_profiles: { findMany },
  } as unknown as PrismaService
  return {
    repository: new PrismaDirectorProfileRepository(prisma),
    findMany,
  }
}

describe('PrismaDirectorProfileRepository review scope', () => {
  it('limits a campus administrator to directors assigned to that campus', async () => {
    const campusId = 'campus-id'
    const { repository, findMany } = createRepository({
      university_id: 'university-id',
      campus_id: campusId,
      campuses: { university_id: 'university-id' },
    })

    await repository.listPendingForAdministrator('local-admin-id')

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          users_director_profiles_user_idTousers: {
            is: expect.objectContaining({
              role: { in: ['STUDENT', 'DIRECTOR'] },
              status: 'ACTIVE',
              university_id: 'university-id',
              campus_id: campusId,
            }),
          },
        }),
      }),
    )
  })

  it('limits a university administrator to active directors in that university', async () => {
    const { repository, findMany } = createRepository({
      university_id: 'university-id',
      campus_id: null,
      campuses: null,
    })

    await repository.listPendingForAdministrator('local-admin-id')

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          users_director_profiles_user_idTousers: {
            is: {
              role: { in: ['STUDENT', 'DIRECTOR'] },
              status: 'ACTIVE',
              university_id: 'university-id',
            },
          },
        }),
      }),
    )
  })
})

describe('PrismaDirectorProfileRepository approval', () => {
  it('promotes an approved student applicant to director in the same review', async () => {
    const updateUser = vi.fn().mockResolvedValue({ count: 1 })
    const transaction = {
      users: {
        findFirst: vi.fn().mockResolvedValue({
          university_id: 'university-id',
          campus_id: null,
          campuses: null,
        }),
        updateMany: updateUser,
      },
      director_profiles: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUnique: vi.fn().mockResolvedValue({
          user_id: 'student-id',
          users_director_profiles_user_idTousers: { role: 'STUDENT' },
        }),
      },
      audit_logs: { create: vi.fn() },
      notifications: { create: vi.fn() },
    }
    const prisma = {
      $transaction: vi.fn((callback) => callback(transaction)),
    } as unknown as PrismaService
    const repository = new PrismaDirectorProfileRepository(prisma)

    await repository.reviewProfile({
      actor: {
        id: 'admin-id',
        firstName: 'Ada',
        lastName: 'Lovelace',
        ipAddress: null,
        role: 'ADMIN_LOCAL',
      },
      profileId: 'profile-id',
      decision: 'APPROVED',
      reason: null,
      now: new Date('2026-01-01T00:00:00.000Z'),
    })

    expect(updateUser).toHaveBeenCalledWith({
      where: {
        id: 'student-id',
        role: 'STUDENT',
        status: 'ACTIVE',
      },
      data: {
        role: 'DIRECTOR',
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    })
  })

  describe('PrismaDirectorProfileRepository profile mapping', () => {
    it('maps existing string entries to the new structured fields', async () => {
      const findUnique = vi.fn().mockResolvedValue({
        id: 'profile-id',
        summary: 'Professional summary',
        specializations: ['Research'],
        academic_degrees: ['Master of Science'],
        work_experience: ['University lecturer'],
        external_links: [],
        validation_status: 'PENDING',
        rejection_reason: null,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
        director_documents: [],
      })
      const prisma = {
        director_profiles: { findUnique },
      } as unknown as PrismaService
      const repository = new PrismaDirectorProfileRepository(prisma)

      const profile = await repository.findForDirector('director-id')

      expect(profile?.academicDegrees).toEqual([
        { title: 'Master of Science', institution: '', year: '' },
      ])
      expect(profile?.workExperience).toEqual([
        {
          position: 'University lecturer',
          institution: '',
          period: '',
          description: '',
        },
      ])
    })
  })
})
