import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectActor,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class SubmitProjectUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(actor: ProjectActor, projectId: string) {
    const result = await this.repository.submitProject({
      actor,
      projectId,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
