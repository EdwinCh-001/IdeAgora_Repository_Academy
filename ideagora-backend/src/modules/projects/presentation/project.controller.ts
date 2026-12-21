import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { Roles } from '../../../common/auth/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { CancelInvitationUseCase } from '../application/cancel-invitation.use-case.js';
import { ChangeProjectPublicationUseCase } from '../application/change-project-publication.use-case.js';
import { CreateProjectUseCase } from '../application/create-project.use-case.js';
import { DeleteProjectUseCase } from '../application/delete-project.use-case.js';
import { GetProjectUseCase } from '../application/get-project.use-case.js';
import { InviteParticipantUseCase } from '../application/invite-participant.use-case.js';
import { ListProjectActivityUseCase } from '../application/list-project-activity.use-case.js';
import { ListMyProjectsUseCase } from '../application/list-my-projects.use-case.js';
import { ListRecommendedProjectsUseCase } from '../application/list-recommended-projects.use-case.js';
import { ListProjectInvitationsUseCase } from '../application/list-project-invitations.use-case.js';
import { ListProjectMembersUseCase } from '../application/list-project-members.use-case.js';
import { RemoveProjectMemberUseCase } from '../application/remove-project-member.use-case.js';
import { SubmitProjectUseCase } from '../application/submit-project.use-case.js';
import { UpdateProjectUseCase } from '../application/update-project.use-case.js';
import { getProjectActor } from './project-actor.util.js';
import { InviteParticipantDto } from './dto/invite-participant.dto.js';
import { CreateProjectDto, UpdateProjectDto } from './dto/project-data.dto.js';

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectController {
  constructor(
    private readonly createProject: CreateProjectUseCase,
    private readonly listMyProjects: ListMyProjectsUseCase,
    private readonly listRecommendedProjects: ListRecommendedProjectsUseCase,
    private readonly getProject: GetProjectUseCase,
    private readonly updateProject: UpdateProjectUseCase,
    private readonly deleteProject: DeleteProjectUseCase,
    private readonly submitProject: SubmitProjectUseCase,
    private readonly changePublication: ChangeProjectPublicationUseCase,
    private readonly listProjectMembers: ListProjectMembersUseCase,
    private readonly removeProjectMember: RemoveProjectMemberUseCase,
    private readonly listProjectInvitations: ListProjectInvitationsUseCase,
    private readonly inviteParticipant: InviteParticipantUseCase,
    private readonly cancelInvitation: CancelInvitationUseCase,
    private readonly listProjectActivity: ListProjectActivityUseCase,
  ) {}

  @Post()
  create(@Body() body: CreateProjectDto, @Req() request: AuthenticatedRequest) {
    return this.createProject.execute(getProjectActor(request), {
      title: body.title,
      description: body.description,
      keywords: body.keywords,
      facultyId: body.facultyId,
      careerId: body.careerId,
    });
  }

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.listMyProjects.execute(getProjectActor(request).id);
  }

  @Get('recommendations')
  recommendations(@Req() request: AuthenticatedRequest) {
    return this.listRecommendedProjects.execute(getProjectActor(request).id);
  }

  @Get(':projectId')
  detail(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.getProject.execute(getProjectActor(request).id, projectId);
  }

  @Get(':projectId/activity')
  activity(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectActivity.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Put(':projectId')
  update(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body() body: UpdateProjectDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.updateProject.execute(getProjectActor(request), {
      projectId,
      title: body.title,
      description: body.description,
      keywords: body.keywords,
      facultyId: body.facultyId,
      careerId: body.careerId,
    });
  }

  @Delete(':projectId')
  remove(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.deleteProject.execute(getProjectActor(request), projectId);
  }

  @Post(':projectId/submit')
  @HttpCode(200)
  submit(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.submitProject.execute(getProjectActor(request), projectId);
  }

  @Post(':projectId/publish')
  @HttpCode(200)
  publish(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.changePublication.execute(
      getProjectActor(request),
      projectId,
      'PUBLISH',
    );
  }

  @Post(':projectId/hide')
  @HttpCode(200)
  hide(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.changePublication.execute(
      getProjectActor(request),
      projectId,
      'HIDE',
    );
  }

  @Get(':projectId/members')
  members(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectMembers.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Delete(':projectId/members/:memberId')
  removeMember(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('memberId', new ParseUUIDPipe()) memberId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.removeProjectMember.execute(
      getProjectActor(request),
      projectId,
      memberId,
    );
  }

  @Get(':projectId/invitations')
  invitations(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectInvitations.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Post(':projectId/invitations')
  invite(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Body() body: InviteParticipantDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.inviteParticipant.execute(
      getProjectActor(request),
      projectId,
      body.email,
      body.role,
    );
  }

  @Delete(':projectId/invitations/:invitationId')
  cancel(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('invitationId', new ParseUUIDPipe()) invitationId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.cancelInvitation.execute(
      getProjectActor(request),
      projectId,
      invitationId,
    );
  }
}
