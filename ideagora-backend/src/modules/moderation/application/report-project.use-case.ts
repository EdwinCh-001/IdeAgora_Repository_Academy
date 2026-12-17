import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PROJECT_REPORT_REPOSITORY,
  type ProjectReportReason,
  type ProjectReportRepository,
} from '../domain/project-report-repository.js';

@Injectable()
export class ReportProjectUseCase {
  constructor(
    @Inject(PROJECT_REPORT_REPOSITORY)
    private readonly repository: ProjectReportRepository,
  ) {}

  async execute(input: {
    reporterId: string;
    projectId: string;
    reason: ProjectReportReason;
    details: string | null;
  }) {
    const result = await this.repository.reportProject({
      ...input,
      now: new Date(),
    });
    if (!result.ok) {
      if (result.reason === 'NOT_FOUND') {
        throw new NotFoundException(
          'El proyecto no existe o no está disponible para denuncias.',
        );
      }
      if (result.reason === 'FORBIDDEN') {
        throw new ForbiddenException('No puedes denunciar tu propio proyecto.');
      }
      throw new ConflictException(
        'Ya registraste una denuncia pendiente para este proyecto.',
      );
    }
    return {
      message:
        'Tu denuncia fue registrada. El equipo de moderación la revisará.',
      report: result.value,
    };
  }
}
