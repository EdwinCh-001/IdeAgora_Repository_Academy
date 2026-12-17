import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectActor,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { ProjectFileStorage } from '../infrastructure/project-file.storage.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class DeleteProjectUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
    private readonly storage: ProjectFileStorage,
  ) {}

  async execute(actor: ProjectActor, projectId: string) {
    const result = await this.repository.deleteProject({ actor, projectId });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    await Promise.all(
      result.value.storagePaths.map((storagePath) =>
        this.storage.remove(storagePath).catch(() => undefined),
      ),
    );
    return { projectId, deleted: true };
  }
}
