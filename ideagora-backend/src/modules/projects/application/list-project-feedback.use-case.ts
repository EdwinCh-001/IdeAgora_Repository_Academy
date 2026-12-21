import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FEEDBACK_REPOSITORY,
  type ProjectFeedbackRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectFeedbackUseCase {
  constructor(
    @Inject(PROJECT_FEEDBACK_REPOSITORY)
    private readonly repository: ProjectFeedbackRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listFeedback(actorId, projectId);
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
