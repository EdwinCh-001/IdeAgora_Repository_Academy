import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectActor,
  type ProjectPublicationAction,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ChangeProjectPublicationUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(
    actor: ProjectActor,
    projectId: string,
    action: ProjectPublicationAction,
  ) {
    const result = await this.repository.changePublication({
      actor,
      projectId,
      action,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
