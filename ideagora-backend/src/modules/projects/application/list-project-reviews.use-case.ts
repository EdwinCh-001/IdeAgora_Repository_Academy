import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REVIEW_REPOSITORY,
  type ProjectReviewRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectReviewsUseCase {
  constructor(
    @Inject(PROJECT_REVIEW_REPOSITORY)
    private readonly repository: ProjectReviewRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listReviews(actorId, projectId);
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
