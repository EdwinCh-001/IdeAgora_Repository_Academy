import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  PROJECT_INTERACTION_REPOSITORY,
  type ProjectFileRepository,
  type ProjectInteractionRepository,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_STORAGE,
  type ProjectFileStoragePort,
} from './ports/project-file-storage.port.js';

@Injectable()
export class DownloadPublicProjectFileUseCase {
  constructor(
    @Inject(PROJECT_FILE_REPOSITORY)
    private readonly repository: ProjectFileRepository,
    @Inject(PROJECT_INTERACTION_REPOSITORY)
    private readonly interactions: ProjectInteractionRepository,
    @Inject(PROJECT_FILE_STORAGE)
    private readonly storage: ProjectFileStoragePort,
  ) {}

  async execute(projectId: string, fileId: string) {
    const file = await this.repository.findPublicFileForDownload(
      projectId,
      fileId,
    );
    if (!file) {
      throw new NotFoundException('Archivo del proyecto no encontrado.');
    }
    const content = await this.storage.read(file.storagePath);
    await this.interactions.registerProjectDownload(projectId);
    return {
      fileName: file.fileName,
      mimeType: file.mimeType,
      content,
    };
  }
}
