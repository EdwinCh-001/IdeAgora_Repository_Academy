import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { ListProjectReportsUseCase } from './application/list-project-reports.use-case.js';
import { ModerateProjectReportUseCase } from './application/moderate-project-report.use-case.js';
import { ReportProjectUseCase } from './application/report-project.use-case.js';
import { PROJECT_REPORT_REPOSITORY } from './domain/project-report-repository.js';
import { PrismaProjectReportRepository } from './infrastructure/prisma-project-report.repository.js';
import { ProjectReportModerationController } from './presentation/project-report-moderation.controller.js';
import { PublicProjectReportController } from './presentation/public-project-report.controller.js';

@Module({
  imports: [AuthenticationModule, PrismaModule],
  controllers: [PublicProjectReportController, ProjectReportModerationController],
  providers: [
    ReportProjectUseCase,
    ListProjectReportsUseCase,
    ModerateProjectReportUseCase,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: PROJECT_REPORT_REPOSITORY,
      useClass: PrismaProjectReportRepository,
    },
  ],
})
export class ModerationModule {}
