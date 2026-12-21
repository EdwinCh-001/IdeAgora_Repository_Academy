import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  type ProjectFileRepository,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_STORAGE,
  type ProjectFileStoragePort,
} from './ports/project-file-storage.port.js';

@Injectable()
export class DownloadProjectFileUseCase {
  constructor(
    @Inject(PROJECT_FILE_REPOSITORY)
    private readonly repository: ProjectFileRepository,
    @Inject(PROJECT_FILE_STORAGE)
    private readonly storage: ProjectFileStoragePort,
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
