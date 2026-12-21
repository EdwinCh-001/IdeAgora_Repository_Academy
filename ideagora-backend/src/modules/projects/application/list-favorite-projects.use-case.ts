import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_INTERACTION_REPOSITORY,
  type ProjectInteractionRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListFavoriteProjectsUseCase {
  constructor(
    @Inject(PROJECT_INTERACTION_REPOSITORY)
    private readonly repository: ProjectInteractionRepository,
  ) {}

  execute(userId: string) {
    return this.repository.listFavoriteProjects(userId);
  }
}
