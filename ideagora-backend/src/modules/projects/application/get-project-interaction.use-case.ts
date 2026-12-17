import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class GetProjectInteractionUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(userId: string, projectId: string) {
    const result = await this.repository.findProjectInteraction(
      userId,
      projectId,
    );
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
