import { PrismaProjectRepository } from './prisma-project.repository.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';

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
    const repository = new PrismaProjectRepository(prisma);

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
    const repository = new PrismaProjectRepository(prisma);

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
});
