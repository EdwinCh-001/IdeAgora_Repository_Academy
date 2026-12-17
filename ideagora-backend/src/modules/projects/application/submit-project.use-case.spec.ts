import { BadRequestException } from '@nestjs/common';
import type {
  ProjectActor,
  ProjectRepository,
  ProjectSummary,
} from '../domain/project-repository.js';
import { SubmitProjectUseCase } from './submit-project.use-case.js';

const actor: ProjectActor = {
  id: 'owner-id',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'STUDENT',
  ipAddress: '127.0.0.1',
};

function createUseCase() {
  const submitProject = vi.fn();
  const repository = { submitProject } as unknown as ProjectRepository;
  return {
    useCase: new SubmitProjectUseCase(repository),
    submitProject,
  };
}

describe('SubmitProjectUseCase', () => {
  it('requires an accepted director before starting the review', async () => {
    const { useCase, submitProject } = createUseCase();
    submitProject.mockResolvedValue({
      ok: false,
      reason: 'DIRECTOR_REQUIRED',
    });

    await expect(useCase.execute(actor, 'project-id')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('requires at least one current file before starting the review', async () => {
    const { useCase, submitProject } = createUseCase();
    submitProject.mockResolvedValue({
      ok: false,
      reason: 'FILES_REQUIRED',
    });

    await expect(useCase.execute(actor, 'project-id')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('returns the project when it moves to review', async () => {
    const { useCase, submitProject } = createUseCase();
    const summary = { id: 'project-id' } as ProjectSummary;
    submitProject.mockResolvedValue({ ok: true, value: summary });

    await expect(useCase.execute(actor, 'project-id')).resolves.toBe(summary);
    expect(submitProject).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        projectId: 'project-id',
        now: expect.any(Date),
      }),
    );
  });
});
