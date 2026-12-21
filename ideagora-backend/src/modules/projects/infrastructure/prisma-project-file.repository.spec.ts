import { PrismaProjectFileRepository } from './prisma-project-file.repository.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { ProjectActor } from '../domain/project-repository.js';

const actor: ProjectActor = {
  id: 'owner-id',
  firstName: 'Ana',
  lastName: 'Colaboradora',
  role: 'STUDENT',
  ipAddress: null,
};

function createTransaction() {
  return {
    projects: {
      findUnique: vi.fn().mockResolvedValue({
        owner_id: actor.id,
        status: 'DRAFT',
        members: [],
      }),
      update: vi.fn().mockResolvedValue({}),
    },
    project_files: {
      findFirst: vi.fn().mockResolvedValue({ file_group_id: 'group-id' }),
    },
    $queryRaw: vi.fn().mockResolvedValue([
      { storage_path: 'one.pdf' },
      { storage_path: 'two.pdf' },
    ]),
    audit_logs: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe('PrismaProjectFileRepository', () => {
  it('deletes every version of an editable file group and audits the action', async () => {
    const transaction = createTransaction();
    const prisma = {
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    } as unknown as PrismaService;
    const repository = new PrismaProjectFileRepository(prisma);

    await expect(
      repository.deleteFile({
        actor,
        projectId: 'project-id',
        fileId: 'version-2',
        now: new Date('2026-01-01T00:00:00.000Z'),
      }),
    ).resolves.toEqual({
      ok: true,
      value: { storagePaths: ['one.pdf', 'two.pdf'] },
    });

    expect(transaction.$queryRaw).toHaveBeenCalled()
    const [deleteQuery] = vi.mocked(transaction.$queryRaw).mock.calls
    expect(deleteQuery[0].join(' ')).toContain('DELETE FROM project_files')
    expect(deleteQuery[0].join(' ')).toContain('RETURNING storage_path')
    expect(transaction.audit_logs.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          action: 'PROJECT_FILE_DELETED',
          entity_id: 'project-id',
        }),
      }),
    );
  });

  it('does not delete a file when the actor cannot edit the project', async () => {
    const transaction = createTransaction();
    transaction.projects.findUnique.mockResolvedValue({
      owner_id: 'another-owner',
      status: 'DRAFT',
      members: [],
    });
    const prisma = {
      $transaction: vi.fn(
        async (callback: (tx: typeof transaction) => Promise<unknown>) =>
          callback(transaction),
      ),
    } as unknown as PrismaService;
    const repository = new PrismaProjectFileRepository(prisma);

    await expect(
      repository.deleteFile({
        actor,
        projectId: 'project-id',
        fileId: 'version-1',
        now: new Date(),
      }),
    ).resolves.toEqual({ ok: false, reason: 'FORBIDDEN' });
    expect(transaction.$queryRaw).not.toHaveBeenCalled();
  });
});
