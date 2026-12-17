import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';

@Injectable()
export class GetPublicProjectUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(projectId: string) {
    const project = await this.repository.findProjectForPublic(projectId);
    if (!project) {
      throw new NotFoundException(
        'El proyecto no existe o todavía no está publicado.',
      );
    }
    await this.repository.registerProjectView(project.id);
    return { ...project, viewCount: project.viewCount + 1 };
  }
}
