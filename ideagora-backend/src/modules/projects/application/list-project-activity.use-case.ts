import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_ACTIVITY_REPOSITORY,
  type ProjectActivityRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectActivityUseCase {
  constructor(
    @Inject(PROJECT_ACTIVITY_REPOSITORY)
    private readonly repository: ProjectActivityRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listProjectActivity(
      actorId,
      projectId,
    );
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
