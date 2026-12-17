import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';

@Injectable()
export class GetProjectUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const project = await this.repository.findProjectForActor(
      actorId,
      projectId,
    );
    if (!project) {
      throw new NotFoundException(
        'El proyecto no existe o no tienes acceso a su espacio de trabajo.',
      );
    }
    return project;
  }
}
