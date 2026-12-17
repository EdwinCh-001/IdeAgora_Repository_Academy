import type {
  ProjectActor,
  ProjectRepository,
} from '../domain/project-repository.js';
import { GetProjectInteractionUseCase } from './get-project-interaction.use-case.js';
import { SetProjectFavoriteUseCase } from './set-project-favorite.use-case.js';
import { SetProjectLikeUseCase } from './set-project-like.use-case.js';

const actor: ProjectActor = {
  id: 'reader-id',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'STUDENT',
  ipAddress: '127.0.0.1',
};

describe('Project interaction use cases', () => {
  it('returns the current interaction state', async () => {
    const interaction = {
      projectId: 'project-id',
      liked: true,
      favorited: false,
      likeCount: 3,
      favoriteCount: 1,
    };
    const findProjectInteraction = vi.fn().mockResolvedValue({
      ok: true,
      value: interaction,
    });
    const repository = {
      findProjectInteraction,
    } as unknown as ProjectRepository;
    const useCase = new GetProjectInteractionUseCase(repository);

    await expect(useCase.execute(actor.id, 'project-id')).resolves.toBe(
      interaction,
    );
    expect(findProjectInteraction).toHaveBeenCalledWith(
      'reader-id',
      'project-id',
    );
  });

  it('likes a published project idempotently', async () => {
    const interaction = {
      projectId: 'project-id',
      liked: true,
      favorited: false,
      likeCount: 4,
      favoriteCount: 1,
    };
    const setProjectLike = vi.fn().mockResolvedValue({
      ok: true,
      value: interaction,
    });
    const repository = { setProjectLike } as unknown as ProjectRepository;
    const useCase = new SetProjectLikeUseCase(repository);

    await expect(
      useCase.execute(actor, 'project-id', true),
    ).resolves.toBe(interaction);
    expect(setProjectLike).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        projectId: 'project-id',
        liked: true,
        now: expect.any(Date),
      }),
    );
  });

  it('removes a favorite', async () => {
    const interaction = {
      projectId: 'project-id',
      liked: false,
      favorited: false,
      likeCount: 4,
      favoriteCount: 0,
    };
    const setProjectFavorite = vi.fn().mockResolvedValue({
      ok: true,
      value: interaction,
    });
    const repository = {
      setProjectFavorite,
    } as unknown as ProjectRepository;
    const useCase = new SetProjectFavoriteUseCase(repository);

    await expect(
      useCase.execute(actor, 'project-id', false),
    ).resolves.toBe(interaction);
    expect(setProjectFavorite).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        projectId: 'project-id',
        favorited: false,
      }),
    );
  });
});
