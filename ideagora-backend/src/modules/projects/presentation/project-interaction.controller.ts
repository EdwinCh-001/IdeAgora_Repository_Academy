import {
  Controller,
  Delete,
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
import { GetProjectInteractionUseCase } from '../application/get-project-interaction.use-case.js';
import { ListFavoriteProjectsUseCase } from '../application/list-favorite-projects.use-case.js';
import { ListLikedProjectsUseCase } from '../application/list-liked-projects.use-case.js';
import { SetProjectFavoriteUseCase } from '../application/set-project-favorite.use-case.js';
import { SetProjectLikeUseCase } from '../application/set-project-like.use-case.js';
import { getProjectActor } from './project-actor.util.js';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectInteractionController {
  constructor(
    private readonly getProjectInteraction: GetProjectInteractionUseCase,
    private readonly setProjectLike: SetProjectLikeUseCase,
    private readonly setProjectFavorite: SetProjectFavoriteUseCase,
    private readonly listFavoriteProjects: ListFavoriteProjectsUseCase,
    private readonly listLikedProjects: ListLikedProjectsUseCase,
  ) {}

  @Get('me/favorites')
  favorites(@Req() request: AuthenticatedRequest) {
    return this.listFavoriteProjects.execute(getProjectActor(request).id);
  }

  @Get('me/likes')
  likes(@Req() request: AuthenticatedRequest) {
    return this.listLikedProjects.execute(getProjectActor(request).id);
  }

  @Get(':projectId/interaction')
  interaction(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.getProjectInteraction.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Post(':projectId/like')
  @HttpCode(200)
  like(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.setProjectLike.execute(
      getProjectActor(request),
      projectId,
      true,
    );
  }

  @Delete(':projectId/like')
  unlike(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.setProjectLike.execute(
      getProjectActor(request),
      projectId,
      false,
    );
  }

  @Post(':projectId/favorite')
  @HttpCode(200)
  favorite(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.setProjectFavorite.execute(
      getProjectActor(request),
      projectId,
      true,
    );
  }

  @Delete(':projectId/favorite')
  unfavorite(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.setProjectFavorite.execute(
      getProjectActor(request),
      projectId,
      false,
    );
  }
}
