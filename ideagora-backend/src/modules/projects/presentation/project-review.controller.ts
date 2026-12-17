import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import { ListProjectReviewsUseCase } from '../application/list-project-reviews.use-case.js';
import { SubmitProjectReviewUseCase } from '../application/submit-project-review.use-case.js';
import { getProjectActor } from './project-actor.util.js';
import { SubmitProjectReviewDto } from './dto/submit-project-review.dto.js';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectReviewController {
  constructor(
    private readonly listProjectReviews: ListProjectReviewsUseCase,
    private readonly submitProjectReview: SubmitProjectReviewUseCase,
  ) {}

  @Get(':projectId/reviews')
  list(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectReviews.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Post(':projectId/reviews')
  @Roles('DIRECTOR')
  @HttpCode(200)
  submit(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body() body: SubmitProjectReviewDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.submitProjectReview.execute(
      getProjectActor(request),
      projectId,
      body.decision,
      body.comments ?? '',
    );
  }
}
