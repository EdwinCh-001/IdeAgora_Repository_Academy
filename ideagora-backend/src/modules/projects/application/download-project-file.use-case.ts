import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { ProjectFileStorage } from '../infrastructure/project-file.storage.js';

@Injectable()
export class DownloadProjectFileUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
    private readonly storage: ProjectFileStorage,
  ) {}

  async execute(actorId: string, projectId: string, fileId: string) {
    const file = await this.repository.findFileForDownload(
      actorId,
      projectId,
      fileId,
    );
    if (!file) {
      throw new NotFoundException('Archivo del proyecto no encontrado.');
    }
    return {
      fileName: file.fileName,
      mimeType: file.mimeType,
      content: await this.storage.read(file.storagePath),
    };
  }
}
