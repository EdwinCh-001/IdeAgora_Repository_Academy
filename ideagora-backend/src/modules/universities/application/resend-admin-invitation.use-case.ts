import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import {
  UNIVERSITY_REPOSITORY,
  type UniversityActor,
  type UniversityRepository,
} from '../domain/university-repository.js';

@Injectable()
export class ResendAdminInvitationUseCase {
  constructor(
    @Inject(UNIVERSITY_REPOSITORY)
    private readonly universityRepository: UniversityRepository,
  ) {}

  async execute(
    universityId: string,
    administratorId: string,
    actor: UniversityActor,
  ): Promise<{ message: string }> {
    const [university, administrator] = await Promise.all([
      this.universityRepository.findById(universityId),
      this.universityRepository.findPendingLocalAdministrator(
        universityId,
        administratorId,
      ),
    ]);
    if (!university || !administrator) {
      throw new NotFoundException(
        'No se encontró una invitación pendiente para ese administrador.',
      );
    }

    const token = randomBytes(32).toString('hex');
    const replaced = await this.universityRepository.replaceInvitationToken(
      administratorId,
      createHash('sha256').update(token).digest('hex'),
      new Date(Date.now() + 72 * 60 * 60 * 1000),
      token,
      actor,
    );
    if (!replaced) {
      throw new NotFoundException(
        'No se encontró una invitación pendiente para ese administrador.',
      );
    }

    return { message: 'Se encoló un nuevo enlace de asignación.' };
  }
}
