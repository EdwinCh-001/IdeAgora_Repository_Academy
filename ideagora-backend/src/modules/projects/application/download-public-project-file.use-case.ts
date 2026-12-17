import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { ProjectFileStorage } from '../infrastructure/project-file.storage.js';

@Injectable()
export class DownloadPublicProjectFileUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
    private readonly storage: ProjectFileStorage,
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
    await this.repository.registerProjectDownload(projectId);
    return {
      fileName: file.fileName,
      mimeType: file.mimeType,
      content,
    };
  }
}
