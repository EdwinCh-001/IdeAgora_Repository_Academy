import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PROJECT_REPORT_REPOSITORY,
  type ProjectReportAction,
  type ProjectReportRepository,
  type ReportActor,
} from '../domain/project-report-repository.js';

@Injectable()
export class ModerateProjectReportUseCase {
  constructor(
    @Inject(PROJECT_REPORT_REPOSITORY)
    private readonly repository: ProjectReportRepository,
  ) {}

  async execute(input: {
    actor: ReportActor;
    reportId: string;
    action: ProjectReportAction;
    resolution: string | null;
  }) {
    const result = await this.repository.moderateReport({
      ...input,
      now: new Date(),
    });
    if (!result.ok) {
      if (result.reason === 'NOT_FOUND') {
        throw new NotFoundException(
          'La denuncia no existe o está fuera de tu ámbito.',
        );
      }
      if (result.reason === 'FORBIDDEN') {
        throw new ForbiddenException(
          'No tienes permisos para moderar esta denuncia.',
        );
      }
      throw new BadRequestException(
        'La denuncia o el proyecto no permiten esa acción en su estado actual.',
      );
    }
    return result.value;
  }
}
