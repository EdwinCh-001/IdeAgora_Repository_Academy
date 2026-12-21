import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  type ProjectActor,
  type ProjectFileRepository,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_STORAGE,
  type ProjectFileStoragePort,
} from './ports/project-file-storage.port.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class DeleteProjectFileUseCase {
  constructor(
    @Inject(PROJECT_FILE_REPOSITORY)
    private readonly repository: ProjectFileRepository,
    @Inject(PROJECT_FILE_STORAGE)
    private readonly storage: ProjectFileStoragePort,
  ) {}

  async execute(
    actor: ProjectActor,
    projectId: string,
    fileId: string,
  ): Promise<{ projectId: string; fileId: string; deleted: true }> {
    const result = await this.repository.deleteFile({
      actor,
      projectId,
      fileId,
      now: new Date(),
    });
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }

    await Promise.all(
      result.value.storagePaths.map((storagePath) =>
        this.storage.remove(storagePath),
      ),
    );
    return { projectId, fileId, deleted: true };
  }
}
