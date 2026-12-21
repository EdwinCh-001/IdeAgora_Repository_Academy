import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_LIFECYCLE_REPOSITORY,
  type ProjectActor,
  type ProjectLifecycleRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class SubmitProjectUseCase {
  constructor(
    @Inject(PROJECT_LIFECYCLE_REPOSITORY)
    private readonly repository: ProjectLifecycleRepository,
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
