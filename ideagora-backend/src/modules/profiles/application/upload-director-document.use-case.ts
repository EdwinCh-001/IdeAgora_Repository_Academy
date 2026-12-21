import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  DIRECTOR_PROFILE_REPOSITORY,
  type DirectorProfileActor,
  type DirectorProfileRepository,
} from '../domain/director-profile-repository.js';
import {
  DIRECTOR_DOCUMENT_STORAGE,
  type DirectorDocumentStoragePort,
  type UploadedPdfFile,
} from './ports/director-document-storage.port.js';

@Injectable()
export class UploadDirectorDocumentUseCase {
  constructor(
    @Inject(DIRECTOR_PROFILE_REPOSITORY)
    private readonly repository: DirectorProfileRepository,
    @Inject(DIRECTOR_DOCUMENT_STORAGE)
    private readonly storage: DirectorDocumentStoragePort,
  ) {}

  async execute(
    actor: DirectorProfileActor,
    file: UploadedPdfFile | undefined,
  ) {
    const currentProfile = await this.repository.findForDirector(actor.id);
    if (!currentProfile) {
      throw new BadRequestException(
        'Guarda primero tu hoja de vida antes de adjuntar documentos.',
      );
    }
    if (
      actor.role === 'STUDENT' &&
      currentProfile.validationStatus !== 'DRAFT' &&
      currentProfile.validationStatus !== 'REJECTED'
    ) {
      throw new BadRequestException(
        'Tu solicitud ya fue enviada y no se puede modificar mientras está en revisión.',
      );
    }

    const savedFile = await this.storage.save(file);
    let profile;
    try {
      profile = await this.repository.addDocument(
        actor.id,
        {
          fileName: savedFile.fileName,
          storagePath: savedFile.storagePath,
          mimeType: 'application/pdf',
          sizeBytes: savedFile.sizeBytes,
        },
        actor,
      );
    } catch (error) {
      await this.storage.remove(savedFile.storagePath);
      throw error;
    }
    if (!profile) {
      await this.storage.remove(savedFile.storagePath);
      throw new BadRequestException(
        'Guarda primero tu hoja de vida antes de adjuntar documentos.',
      );
    }
    return profile;
  }
}
