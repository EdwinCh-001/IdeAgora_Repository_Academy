import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ReportProjectUseCase } from '../application/report-project.use-case.js';
import { ReportProjectDto } from './dto/report-project.dto.js';

@Controller('public/projects')
@UseGuards(JwtAuthGuard)
export class PublicProjectReportController {
  constructor(private readonly reportProject: ReportProjectUseCase) {}

  @Post(':projectId/reports')
  @HttpCode(HttpStatus.CREATED)
  report(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body() body: ReportProjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) {
      throw new UnauthorizedException('Inicia sesión para continuar.');
    }
    return this.reportProject.execute({
      reporterId: request.user.id,
      projectId,
      reason: body.reason,
      details: body.details ?? null,
    });
  }
}
