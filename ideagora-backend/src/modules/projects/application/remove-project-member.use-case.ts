import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_COLLABORATION_REPOSITORY,
  type ProjectActor,
  type ProjectCollaborationRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class RemoveProjectMemberUseCase {
  constructor(
    @Inject(PROJECT_COLLABORATION_REPOSITORY)
    private readonly repository: ProjectCollaborationRepository,
  ) {}

  async execute(actor: ProjectActor, projectId: string, memberId: string) {
    const result = await this.repository.removeMember({
      actor,
      projectId,
      memberId,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return { memberId, removed: true };
  }
}
