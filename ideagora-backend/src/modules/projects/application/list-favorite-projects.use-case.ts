import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListFavoriteProjectsUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  execute(userId: string) {
    return this.repository.listFavoriteProjects(userId);
  }
}
