import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_LIFECYCLE_REPOSITORY,
  type ProjectActor,
  type ProjectLifecycleRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';
import type { CreateProjectCommand } from './create-project.use-case.js';

export interface UpdateProjectCommand extends CreateProjectCommand {
  projectId: string;
}

@Injectable()
export class UpdateProjectUseCase {
  constructor(
    @Inject(PROJECT_LIFECYCLE_REPOSITORY)
    private readonly repository: ProjectLifecycleRepository,
  ) {}

  async execute(actor: ProjectActor, command: UpdateProjectCommand) {
    const scope = await this.repository.resolveAcademicScope(
      actor.id,
      command.facultyId ?? null,
      command.careerId ?? null,
    );
    if (!scope.ok) {
      throwProjectFailure(scope.reason);
    }

    const result = await this.repository.updateProject({
      actor,
      projectId: command.projectId,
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
