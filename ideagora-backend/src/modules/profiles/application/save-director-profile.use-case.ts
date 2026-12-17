import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  DIRECTOR_PROFILE_REPOSITORY,
  type DirectorProfileActor,
  type DirectorProfileDraft,
  type DirectorProfileRepository,
} from '../domain/director-profile-repository.js';

@Injectable()
export class SaveDirectorProfileUseCase {
  constructor(
    @Inject(DIRECTOR_PROFILE_REPOSITORY)
    private readonly repository: DirectorProfileRepository,
  ) {}

  async execute(actor: DirectorProfileActor, draft: DirectorProfileDraft) {
    if (actor.role === 'STUDENT') {
      const current = await this.repository.findForDirector(actor.id);
      if (
        current?.validationStatus === 'PENDING' ||
        current?.validationStatus === 'APPROVED'
      ) {
        throw new BadRequestException(
          'Tu solicitud ya fue enviada y no se puede modificar mientras está en revisión.',
        );
      }
    }
    return this.repository.saveForDirector(actor, draft);
  }
}
