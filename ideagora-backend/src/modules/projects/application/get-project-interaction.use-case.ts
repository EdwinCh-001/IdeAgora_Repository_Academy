import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_INTERACTION_REPOSITORY,
  type ProjectInteractionRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class GetProjectInteractionUseCase {
  constructor(
    @Inject(PROJECT_INTERACTION_REPOSITORY)
    private readonly repository: ProjectInteractionRepository,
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
