import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectActor,
  type ProjectRepository,
} from '../domain/project-repository.js';
import {
  ProjectFileStorage,
  type UploadedProjectFile,
} from '../infrastructure/project-file.storage.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class AddProjectFileVersionUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
    private readonly storage: ProjectFileStorage,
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
