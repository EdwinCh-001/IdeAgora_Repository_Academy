import { PrismaProjectCatalogRepository } from './prisma-project-catalog.repository.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { ProjectActor } from '../domain/project-repository.js';

const actor: ProjectActor = {
  id: 'owner-id',
  firstName: 'Ana',
  lastName: 'Estudiante',
  role: 'STUDENT',
  ipAddress: null,
};

function createRepository(transaction: object) {
  const prisma = {
    $transaction: (operation: (client: unknown) => Promise<unknown>) =>
      operation(transaction),
  } as unknown as PrismaService;
  return new PrismaProjectCatalogRepository(prisma);
}

describe('PrismaProjectCatalogRepository deletion', () => {
  it('rejects deleting a project that has not been hidden', async () => {
    const deleteMany = vi.fn();
    const repository = createRepository({
      projects: {
        findUnique: vi.fn().mockResolvedValue({
          owner_id: actor.id,
          status: 'DRAFT',
          title: 'Borrador',
        }),
        deleteMany,
      },
    });

    await expect(
      repository.deleteProject({ actor, projectId: 'project-id' }),
    ).resolves.toEqual({ ok: false, reason: 'INVALID_STATE' });
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('deletes a hidden project and returns its storage paths for cleanup', async () => {
    const repository = createRepository({
      projects: {
        findUnique: vi.fn().mockResolvedValue({
          owner_id: actor.id,
          status: 'HIDDEN',
          title: 'Proyecto oculto',
        }),
        deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      project_files: {
        findMany: vi
          .fn()
          .mockResolvedValue([{ storage_path: 'projects/file.pdf' }]),
      },
      audit_logs: { create: vi.fn().mockResolvedValue({}) },
    });

    await expect(
      repository.deleteProject({ actor, projectId: 'project-id' }),
    ).resolves.toEqual({
      ok: true,
      value: { storagePaths: ['projects/file.pdf'] },
    });
  });

  it('allows hiding a draft before deletion', async () => {
    const now = new Date('2026-03-10T12:00:00.000Z');
    const updateMany = vi.fn().mockResolvedValue({ count: 1 });
    const repository = createRepository({
      projects: {
        findUnique: vi.fn().mockResolvedValue({
          owner_id: actor.id,
          status: 'DRAFT',
          approved_at: null,
        }),
        updateMany,
        findUniqueOrThrow: vi.fn().mockResolvedValue({
          id: 'project-id',
          title: 'Borrador',
          description: 'Descripción',
          keywords: [],
          status: 'HIDDEN',
          owner_id: actor.id,
          director_id: null,
          university_id: 'university-id',
          campus_id: null,
          faculty_id: null,
          career_id: null,
          created_at: now,
          updated_at: now,
          submitted_at: null,
          approved_at: null,
          published_at: null,
          view_count: 0,
          download_count: 0,
          owner: {
            id: actor.id,
            first_name: actor.firstName,
            last_name: actor.lastName,
            email: 'ana@example.edu',
          },
          director: null,
          universities: { name: 'Universidad', acronym: null },
          campuses: null,
          faculties: null,
          careers: null,
          _count: { members: 1, files: 0, likes: 0, favorites: 0 },
        }),
      },
      audit_logs: { create: vi.fn().mockResolvedValue({}) },
    });

    await expect(
      repository.changePublication({
        actor,
        projectId: 'project-id',
        action: 'HIDE',
        now,
      }),
    ).resolves.toMatchObject({
      ok: true,
      value: { status: 'HIDDEN' },
    });
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { in: expect.arrayContaining(['DRAFT']) },
        }),
      }),
    );
  });

  it('does not republish a hidden project that has never been approved', async () => {
    const updateMany = vi.fn();
    const repository = createRepository({
      projects: {
        findUnique: vi.fn().mockResolvedValue({
          owner_id: actor.id,
          status: 'HIDDEN',
          approved_at: null,
        }),
        updateMany,
      },
    });

    await expect(
      repository.changePublication({
        actor,
        projectId: 'project-id',
        action: 'PUBLISH',
        now: new Date(),
      }),
    ).resolves.toEqual({ ok: false, reason: 'INVALID_STATE' });
    expect(updateMany).not.toHaveBeenCalled();
  });
});
