import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_COLLABORATION_REPOSITORY,
  type ProjectInvitationDecision,
  type ProjectCollaborationRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class RespondToInvitationUseCase {
  constructor(
    @Inject(PROJECT_COLLABORATION_REPOSITORY)
    private readonly repository: ProjectCollaborationRepository,
  ) {}

  async execute(
    userId: string,
    invitationId: string,
    decision: ProjectInvitationDecision,
  ) {
    const result = await this.repository.respondToInvitation({
      userId,
      invitationId,
      decision,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
