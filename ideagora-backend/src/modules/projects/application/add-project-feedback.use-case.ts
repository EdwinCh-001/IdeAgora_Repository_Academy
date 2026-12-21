import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FEEDBACK_REPOSITORY,
  type ProjectActor,
  type ProjectFeedbackCategory,
  type ProjectFeedbackRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class AddProjectFeedbackUseCase {
  constructor(
    @Inject(PROJECT_FEEDBACK_REPOSITORY)
    private readonly repository: ProjectFeedbackRepository,
  ) {}

  async execute(
    actor: ProjectActor,
    projectId: string,
    category: ProjectFeedbackCategory,
    body: string,
  ) {
    const result = await this.repository.addFeedback({
      actor,
      projectId,
      category,
      body,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
