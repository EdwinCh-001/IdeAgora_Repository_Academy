import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { Roles } from '../../../common/auth/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { ListProjectReportsUseCase } from '../application/list-project-reports.use-case.js';
import { ModerateProjectReportUseCase } from '../application/moderate-project-report.use-case.js';
import type { ReportActor } from '../domain/project-report-repository.js';
import { ModerateProjectReportDto } from './dto/moderate-project-report.dto.js';

@Controller('administration/reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN_GLOBAL', 'ADMIN_LOCAL')
export class ProjectReportModerationController {
  constructor(
    private readonly listProjectReports: ListProjectReportsUseCase,
    private readonly moderateProjectReport: ModerateProjectReportUseCase,
  ) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    const actor = this.getActor(request);
    return this.listProjectReports.execute(actor.id, actor.role);
  }

  @Patch(':reportId')
  moderate(
    @Param('reportId', new ParseUUIDPipe()) reportId: string,
    @Body() body: ModerateProjectReportDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.moderateProjectReport.execute({
      actor: this.getActor(request),
      reportId,
      action: body.action,
      resolution: body.resolution ?? null,
    });
  }

  private getActor(request: AuthenticatedRequest): ReportActor {
    if (!request.user) {
      throw new UnauthorizedException('Inicia sesión para continuar.');
    }
    return {
      id: request.user.id,
      firstName: request.user.firstName,
      lastName: request.user.lastName,
      role: request.user.role,
      ipAddress: request.ip ?? null,
    };
  }
}
