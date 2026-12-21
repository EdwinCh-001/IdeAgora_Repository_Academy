import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_COLLABORATION_REPOSITORY,
  type ProjectCollaborationRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectMembersUseCase {
  constructor(
    @Inject(PROJECT_COLLABORATION_REPOSITORY)
    private readonly repository: ProjectCollaborationRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listMembers(actorId, projectId);
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
