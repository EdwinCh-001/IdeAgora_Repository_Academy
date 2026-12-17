import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { UserRole } from '../../authentication/domain/authentication-repository.js';
import {
  ANALYTICS_REPOSITORY,
  type AnalyticsRepository,
} from '../domain/analytics-repository.js';

@Injectable()
export class GetAnalyticsOverviewUseCase {
  constructor(
    @Inject(ANALYTICS_REPOSITORY)
    private readonly repository: AnalyticsRepository,
  ) {}

  async execute(actorId: string, role: UserRole) {
    const overview = await this.repository.getOverview(actorId, role);
    if (!overview) {
      throw new ForbiddenException(
        'No tienes un ámbito administrativo válido para consultar estadísticas.',
      );
    }
    return overview;
  }
}
