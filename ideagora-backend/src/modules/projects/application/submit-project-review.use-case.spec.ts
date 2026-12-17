import { BadRequestException } from '@nestjs/common';
import type {
  ProjectActor,
  ProjectRepository,
  ProjectReview,
} from '../domain/project-repository.js';
import { SubmitProjectReviewUseCase } from './submit-project-review.use-case.js';

const actor: ProjectActor = {
  id: 'director-id',
  firstName: 'Grace',
  lastName: 'Hopper',
  role: 'DIRECTOR',
  ipAddress: '127.0.0.1',
};

function createUseCase() {
  const addReview = vi.fn();
  const repository = { addReview } as unknown as ProjectRepository;
  return {
    useCase: new SubmitProjectReviewUseCase(repository),
    addReview,
  };
}

describe('SubmitProjectReviewUseCase', () => {
  it('does not request changes without observations', async () => {
    const { useCase, addReview } = createUseCase();

    await expect(
      useCase.execute(actor, 'project-id', 'CHANGES_REQUESTED', '  '),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(addReview).not.toHaveBeenCalled();
  });

  it('does not reject a project without observations', async () => {
    const { useCase, addReview } = createUseCase();

    await expect(
      useCase.execute(actor, 'project-id', 'REJECTED', ''),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(addReview).not.toHaveBeenCalled();
  });

  it('records an approval and its optional observations', async () => {
    const { useCase, addReview } = createUseCase();
    const review = { id: 'review-id' } as ProjectReview;
    addReview.mockResolvedValue({ ok: true, value: review });

    await expect(
      useCase.execute(actor, 'project-id', 'APPROVED', '  Buen trabajo  '),
    ).resolves.toBe(review);
    expect(addReview).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        projectId: 'project-id',
        decision: 'APPROVED',
        comments: 'Buen trabajo',
      }),
    );
  });

  it('does not allow approving a project without current files', async () => {
    const { useCase, addReview } = createUseCase();
    addReview.mockResolvedValue({ ok: false, reason: 'FILES_REQUIRED' });

    await expect(
      useCase.execute(actor, 'project-id', 'APPROVED', ''),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
