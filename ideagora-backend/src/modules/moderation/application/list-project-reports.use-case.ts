import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { UserRole } from '../../authentication/domain/authentication-repository.js';
import {
  PROJECT_REPORT_REPOSITORY,
  type ProjectReportRepository,
} from '../domain/project-report-repository.js';

@Injectable()
export class ListProjectReportsUseCase {
  constructor(
    @Inject(PROJECT_REPORT_REPOSITORY)
    private readonly repository: ProjectReportRepository,
  ) {}

  async execute(actorId: string, role: UserRole) {
    const reports = await this.repository.listReports(actorId, role);
    if (!reports) {
      throw new ForbiddenException(
        'No tienes un ámbito administrativo válido para revisar denuncias.',
      );
    }
    return { items: reports, pendingCount: reports.filter((report) => report.status === 'PENDING').length };
  }
}
