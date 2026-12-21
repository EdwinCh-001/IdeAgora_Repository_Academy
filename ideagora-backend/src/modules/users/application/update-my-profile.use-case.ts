import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  USER_PROFILE_REPOSITORY,
  type ProfileActor,
  type UserProfileRepository,
} from '../domain/user-profile-repository.js';
import {
  PROFILE_AVATAR_STORAGE,
  type ProfileAvatarStoragePort,
  type UploadedAvatarFile,
} from './ports/profile-avatar-storage.port.js';

export interface UpdateMyProfileCommand {
  firstName?: string;
  lastName?: string;
  phone?: string;
  jobTitle?: string;
  interestIds?: string[];
}

@Injectable()
export class UpdateMyProfileUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly repository: UserProfileRepository,
    @Inject(PROFILE_AVATAR_STORAGE)
    private readonly avatarStorage: ProfileAvatarStoragePort,
  ) {}

  async execute(
    actor: ProfileActor,
    command: UpdateMyProfileCommand,
    avatar: UploadedAvatarFile | undefined,
  ) {
    const current = await this.repository.getProfile(actor.id);
    if (!current) {
      throw new NotFoundException('El perfil no existe.');
    }

    if (command.interestIds !== undefined) {
      const existing = await this.repository.findExistingInterestIds(
        command.interestIds,
      );
      if (existing.length !== command.interestIds.length) {
        throw new BadRequestException(
          'Una de las etiquetas de interés seleccionadas no es válida.',
        );
      }
    }

    let avatarUrl: string | undefined;
    let savedAvatarUrl: string | null = null;
    if (avatar) {
      const saved = await this.avatarStorage.save(avatar);
      savedAvatarUrl = saved.url;
      avatarUrl = saved.url;
    }

    let updated;
    try {
      updated = await this.repository.updateProfile({
        userId: actor.id,
        actor,
        firstName: normalizeText(command.firstName),
        lastName: normalizeText(command.lastName),
        phone:
          command.phone === undefined
            ? undefined
            : normalizeOptionalText(command.phone),
        jobTitle:
          command.jobTitle === undefined
            ? undefined
            : normalizeOptionalText(command.jobTitle),
        interestIds: command.interestIds,
        avatarUrl,
        now: new Date(),
      });
    } catch (error) {
      if (savedAvatarUrl) {
        await this.avatarStorage.removeByUrl(savedAvatarUrl);
      }
      throw error;
    }

    if (!updated) {
      if (savedAvatarUrl) {
        await this.avatarStorage.removeByUrl(savedAvatarUrl);
      }
      throw new NotFoundException('El perfil no existe.');
    }

    if (savedAvatarUrl && current.avatarUrl !== savedAvatarUrl) {
      await this.avatarStorage.removeByUrl(current.avatarUrl);
    }
    return updated;
  }
}

function normalizeText(value: string | undefined): string | undefined {
  return value === undefined ? undefined : value.trim();
}

function normalizeOptionalText(
  value: string | undefined,
): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}
