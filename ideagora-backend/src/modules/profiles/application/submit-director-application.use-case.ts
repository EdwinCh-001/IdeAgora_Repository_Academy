import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  DIRECTOR_PROFILE_REPOSITORY,
  type DirectorProfileActor,
  type DirectorProfileRepository,
} from '../domain/director-profile-repository.js';

@Injectable()
export class SubmitDirectorApplicationUseCase {
  constructor(
    @Inject(DIRECTOR_PROFILE_REPOSITORY)
    private readonly repository: DirectorProfileRepository,
  ) {}

  async execute(actor: DirectorProfileActor) {
    if (actor.role !== 'STUDENT') {
      throw new BadRequestException(
        'Solo las cuentas de estudiante pueden solicitar el ascenso a director.',
      );
    }

    const profile = await this.repository.findForDirector(actor.id);
    if (
      !profile ||
      profile.validationStatus !== 'DRAFT' ||
      !profile.summary.trim() ||
      profile.specializations.length === 0 ||
      profile.academicDegrees.length === 0 ||
      profile.academicDegrees.some(
        (degree) => !degree.title.trim() || !degree.institution.trim(),
      ) ||
      profile.workExperience.length === 0 ||
      profile.workExperience.some(
        (experience) =>
          !experience.position.trim() || !experience.institution.trim(),
      ) ||
      profile.documents.length === 0
    ) {
      throw new BadRequestException(
        'Completa tu información profesional y adjunta al menos un documento de respaldo antes de enviar la solicitud.',
      );
    }

    const submitted = await this.repository.submitApplication(
      actor,
      profile.id,
      new Date(),
    );
    if (!submitted) {
      throw new BadRequestException(
        'La solicitud cambió mientras se enviaba. Actualiza la página e inténtalo nuevamente.',
      );
    }
    return submitted;
  }
}
