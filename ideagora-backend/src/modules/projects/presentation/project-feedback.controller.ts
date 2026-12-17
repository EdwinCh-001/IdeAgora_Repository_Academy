import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { Roles } from '../../../common/auth/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { AddProjectFeedbackUseCase } from '../application/add-project-feedback.use-case.js';
import { ListProjectFeedbackUseCase } from '../application/list-project-feedback.use-case.js';
import { getProjectActor } from './project-actor.util.js';
import { AddProjectFeedbackDto } from './dto/add-project-feedback.dto.js';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectFeedbackController {
  constructor(
    private readonly addProjectFeedback: AddProjectFeedbackUseCase,
    private readonly listProjectFeedback: ListProjectFeedbackUseCase,
  ) {}

  @Get(':projectId/feedback')
  list(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectFeedback.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Post(':projectId/feedback')
  add(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body() body: AddProjectFeedbackDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.addProjectFeedback.execute(
      getProjectActor(request),
      projectId,
      body.category,
      body.body,
    );
  }
}
