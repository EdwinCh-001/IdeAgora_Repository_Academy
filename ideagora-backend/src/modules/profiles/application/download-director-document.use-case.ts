import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  DIRECTOR_PROFILE_REPOSITORY,
  type DirectorProfileRepository,
} from '../domain/director-profile-repository.js';
import {
  DIRECTOR_DOCUMENT_STORAGE,
  type DirectorDocumentStoragePort,
} from './ports/director-document-storage.port.js';

@Injectable()
export class DownloadDirectorDocumentUseCase {
  constructor(
    @Inject(DIRECTOR_PROFILE_REPOSITORY)
    private readonly repository: DirectorProfileRepository,
    @Inject(DIRECTOR_DOCUMENT_STORAGE)
    private readonly storage: DirectorDocumentStoragePort,
  ) {}

  async execute(userId: string, documentId: string) {
    const document = await this.repository.findDocumentForDirector(
      userId,
      documentId,
    );
    if (!document) {
      throw new NotFoundException('Documento no encontrado.');
    }
    return {
      fileName: document.fileName,
      content: await this.storage.read(document.storagePath),
    };
  }
}
