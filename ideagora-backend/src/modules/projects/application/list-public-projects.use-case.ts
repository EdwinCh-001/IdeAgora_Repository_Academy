import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectCatalogFilters,
  type ProjectRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListPublicProjectsUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  execute(filters: ProjectCatalogFilters) {
    return this.repository.listPublicProjects(filters);
  }
}
