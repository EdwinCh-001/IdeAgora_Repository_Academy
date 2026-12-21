import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REVIEW_REPOSITORY,
  type ProjectActor,
  type ProjectReviewRepository,
  type ProjectReviewDecision,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class SubmitProjectReviewUseCase {
  constructor(
    @Inject(PROJECT_REVIEW_REPOSITORY)
    private readonly repository: ProjectReviewRepository,
  ) {}

  async execute(
    actor: ProjectActor,
    projectId: string,
    decision: ProjectReviewDecision,
    comments: string,
  ) {
    const normalizedComments = comments.trim();
    if (decision !== 'APPROVED' && normalizedComments.length < 5) {
      throw new BadRequestException(
        'Indica observaciones de al menos 5 caracteres para solicitar correcciones o rechazar el proyecto.',
      );
    }

    const result = await this.repository.addReview({
      actor,
      projectId,
      decision,
      comments: normalizedComments,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
