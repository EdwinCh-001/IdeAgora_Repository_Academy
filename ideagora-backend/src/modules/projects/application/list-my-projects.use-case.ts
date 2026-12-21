import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_CATALOG_REPOSITORY,
  type ProjectCatalogRepository,
} from '../domain/project-repository.js';

@Injectable()
export class ListMyProjectsUseCase {
  constructor(
    @Inject(PROJECT_CATALOG_REPOSITORY)
    private readonly repository: ProjectCatalogRepository,
  ) {}

  execute(userId: string) {
    return this.repository.listProjectsForUser(userId);
  }
}
