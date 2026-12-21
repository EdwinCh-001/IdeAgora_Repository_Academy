import { PrismaProjectRepository } from './prisma-project.repository.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { PrismaProjectCatalogRepository } from './prisma-project-catalog.repository.js';
import { PrismaProjectInteractionRepository } from './prisma-project-interaction.repository.js';
import { PrismaProjectCollaborationRepository } from './prisma-project-collaboration.repository.js';
import { PrismaProjectFileRepository } from './prisma-project-file.repository.js';
import { PrismaProjectFeedbackRepository } from './prisma-project-feedback.repository.js';
import { PrismaProjectActivityRepository } from './prisma-project-activity.repository.js';

function createRepository(prisma: PrismaService): PrismaProjectRepository {
  return new PrismaProjectRepository(
    new PrismaProjectCatalogRepository(prisma),
    new PrismaProjectInteractionRepository(prisma),
    new PrismaProjectCollaborationRepository(prisma),
    new PrismaProjectFileRepository(prisma),
    new PrismaProjectFeedbackRepository(prisma),
    new PrismaProjectActivityRepository(prisma),
  );
}

describe('PrismaProjectRepository', () => {
  it('uses the user academic program when project scope is not provided', async () => {
    const prisma = {
      users: {
        findFirst: vi.fn().mockResolvedValue({
          university_id: 'university-id',
          campus_id: 'campus-id',
          faculty_id: 'faculty-id',
          career_id: 'career-id',
          universities: { name: 'University', status: 'ACTIVE' },
          campuses: { name: 'Campus' },
          faculties: { name: 'Faculty' },
          careers: { name: 'Career' },
        }),
      },
      careers: {
        findFirst: vi.fn().mockResolvedValue({
          name: 'Career',
          faculty_id: 'faculty-id',
          faculties: {
            name: 'Faculty',
            university_id: 'university-id',
            campus_id: 'campus-id',
            status: 'ACTIVE',
          },
        }),
      },
    } as unknown as PrismaService;
    const repository = createRepository(prisma);

    await expect(
      repository.resolveAcademicScope('user-id', null, null),
    ).resolves.toEqual({
      ok: true,
      scope: {
        universityId: 'university-id',
        campusId: 'campus-id',
        facultyId: 'faculty-id',
        careerId: 'career-id',
      },
      names: {
        universityName: 'University',
        campusName: 'Campus',
        facultyName: 'Faculty',
        careerName: 'Career',
      },
    });
  });

  it('lists projects owned by, assigned to, or shared with a user', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = {
      projects: { findMany },
    } as unknown as PrismaService;
    const repository = createRepository(prisma);

    await repository.listProjectsForUser('user-id');

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { owner_id: 'user-id' },
            { director_id: 'user-id' },
            { members: { some: { user_id: 'user-id' } } },
          ],
        },
      }),
    );
  });

  it('lists audit history only after verifying project participation', async () => {
    const createdAt = new Date('2026-03-10T12:00:00.000Z');
    const findMany = vi.fn().mockResolvedValue([
      {
        id: 8n,
        action: 'PROJECT_FILE_UPLOADED',
        actor_id: 'user-id',
        actor_name: 'Ana Estudiante',
        created_at: createdAt,
      },
    ]);
    const findFirst = vi.fn().mockResolvedValue({
      owner_id: 'user-id',
      director_id: null,
      status: 'DRAFT',
      members: [],
    });
    const prisma = {
      projects: { findFirst },
      audit_logs: { findMany },
    } as unknown as PrismaService;
    const repository = createRepository(prisma);

    await expect(
      repository.listProjectActivity('user-id', 'project-id'),
    ).resolves.toEqual({
      ok: true,
      value: [
        {
          id: '8',
          action: 'PROJECT_FILE_UPLOADED',
          actorId: 'user-id',
          actorName: 'Ana Estudiante',
          createdAt,
        },
      ],
    });
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 'project-id',
          OR: expect.arrayContaining([{ owner_id: 'user-id' }]),
        }),
      }),
    );
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { entity_type: 'PROJECT', entity_id: 'project-id' },
      }),
    );
  });
});
