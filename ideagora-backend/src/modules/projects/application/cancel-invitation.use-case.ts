import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_COLLABORATION_REPOSITORY,
  type ProjectActor,
  type ProjectCollaborationRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class CancelInvitationUseCase {
  constructor(
    @Inject(PROJECT_COLLABORATION_REPOSITORY)
    private readonly repository: ProjectCollaborationRepository,
  ) {}

  async execute(
    actor: ProjectActor,
    projectId: string,
    invitationId: string,
  ) {
    const result = await this.repository.cancelInvitation({
      actor,
      projectId,
      invitationId,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return { invitationId, cancelled: true };
  }
}
