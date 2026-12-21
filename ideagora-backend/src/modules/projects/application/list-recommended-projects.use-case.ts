import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_RECOMMENDATIONS,
  type ProjectRecommendationPort,
} from './ports/project-discovery.port.js';

const recommendationLimit = 8;

@Injectable()
export class ListRecommendedProjectsUseCase {
  constructor(
    @Inject(PROJECT_RECOMMENDATIONS)
    private readonly recommendations: ProjectRecommendationPort,
  ) {}

  execute(userId: string) {
    return this.recommendations.recommend({
      userId,
      limit: recommendationLimit,
    });
  }
}
