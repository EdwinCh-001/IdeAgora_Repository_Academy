import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_CATALOG_REPOSITORY,
  type ProjectCatalogFilters,
  type ProjectCatalogRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListPublicProjectsUseCase {
  constructor(
    @Inject(PROJECT_CATALOG_REPOSITORY)
    private readonly repository: ProjectCatalogRepository,
  ) {}

  execute(filters: ProjectCatalogFilters) {
    return this.repository.listPublicProjects(filters);
  }
}
