import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_LIFECYCLE_REPOSITORY,
  type ProjectActor,
  type ProjectLifecycleRepository,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_STORAGE,
  type ProjectFileStoragePort,
} from './ports/project-file-storage.port.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class DeleteProjectUseCase {
  constructor(
    @Inject(PROJECT_LIFECYCLE_REPOSITORY)
    private readonly repository: ProjectLifecycleRepository,
    @Inject(PROJECT_FILE_STORAGE)
    private readonly storage: ProjectFileStoragePort,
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
