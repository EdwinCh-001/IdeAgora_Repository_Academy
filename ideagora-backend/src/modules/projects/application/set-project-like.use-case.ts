import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_INTERACTION_REPOSITORY,
  type ProjectActor,
  type ProjectInteractionRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class SetProjectLikeUseCase {
  constructor(
    @Inject(PROJECT_INTERACTION_REPOSITORY)
    private readonly repository: ProjectInteractionRepository,
  ) {}

  async execute(actor: ProjectActor, projectId: string, liked: boolean) {
    const result = await this.repository.setProjectLike({
      actor,
      projectId,
      liked,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
