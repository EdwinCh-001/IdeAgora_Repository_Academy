import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_CATALOG_REPOSITORY,
  type ProjectActor,
  type ProjectCatalogRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

export interface CreateProjectCommand {
  title: string;
  description: string;
  keywords: string[];
  facultyId?: string;
  careerId?: string;
}

@Injectable()
export class CreateProjectUseCase {
  constructor(
    @Inject(PROJECT_CATALOG_REPOSITORY)
    private readonly repository: ProjectCatalogRepository,
  ) {}

  async execute(actor: ProjectActor, command: CreateProjectCommand) {
    const scope = await this.repository.resolveAcademicScope(
      actor.id,
      command.facultyId ?? null,
      command.careerId ?? null,
    );
    if (!scope.ok) {
      throwProjectFailure(scope.reason);
    }

    const result = await this.repository.createProject({
      actor,
      scope: scope.scope,
      title: command.title,
      description: command.description,
      keywords: command.keywords,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
