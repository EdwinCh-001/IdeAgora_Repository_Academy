import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_CATALOG_REPOSITORY,
  PROJECT_INTERACTION_REPOSITORY,
  type ProjectCatalogRepository,
  type ProjectInteractionRepository,
} from '../domain/project-repository.js';

@Injectable()
export class GetPublicProjectUseCase {
  constructor(
    @Inject(PROJECT_CATALOG_REPOSITORY)
    private readonly repository: ProjectCatalogRepository,
    @Inject(PROJECT_INTERACTION_REPOSITORY)
    private readonly interactions: ProjectInteractionRepository,
  ) {}

  async execute(projectId: string) {
    const project = await this.repository.findProjectForPublic(projectId);
    if (!project) {
      throw new NotFoundException(
        'El proyecto no existe o todavía no está publicado.',
      );
    }
    await this.interactions.registerProjectView(project.id);
    return { ...project, viewCount: project.viewCount + 1 };
  }
}
