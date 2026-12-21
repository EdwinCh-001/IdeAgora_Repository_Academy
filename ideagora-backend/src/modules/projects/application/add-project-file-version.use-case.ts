import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  type ProjectActor,
  type ProjectFileRepository,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_STORAGE,
  type ProjectFileStoragePort,
  type UploadedProjectFile,
} from './ports/project-file-storage.port.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class AddProjectFileVersionUseCase {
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
    file: UploadedProjectFile | undefined,
    description: string | null,
  ) {
    const savedFile = await this.storage.save(file);
    const result = await this.repository.createFileVersion({
      actor,
      projectId,
      fileId,
      file: savedFile,
      description,
      now: new Date(),
    });
    if (!result.ok) {
      await this.storage.remove(savedFile.storagePath);
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
