import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_COLLABORATION_REPOSITORY,
  type ProjectCollaborationRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListMyInvitationsUseCase {
  constructor(
    @Inject(PROJECT_COLLABORATION_REPOSITORY)
    private readonly repository: ProjectCollaborationRepository,
  ) {}

  execute(userId: string) {
    return this.repository.listInvitationsForUser(userId);
  }
}
