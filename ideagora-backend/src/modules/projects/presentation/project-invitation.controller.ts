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
import { ListMyInvitationsUseCase } from '../application/list-my-invitations.use-case.js';
import { RespondToInvitationUseCase } from '../application/respond-to-invitation.use-case.js';
import { getProjectActor } from './project-actor.util.js';
import { RespondToInvitationDto } from './dto/respond-to-invitation.dto.js';

@Controller('invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectInvitationController {
  constructor(
    private readonly listMyInvitations: ListMyInvitationsUseCase,
    private readonly respondToInvitation: RespondToInvitationUseCase,
  ) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.listMyInvitations.execute(getProjectActor(request).id);
  }

  @Post(':invitationId/respond')
  @HttpCode(200)
  respond(
    @Param('invitationId', new ParseUUIDPipe()) invitationId: string,
    @Body() body: RespondToInvitationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.respondToInvitation.execute(
      getProjectActor(request).id,
      invitationId,
      body.decision,
    );
  }
}
