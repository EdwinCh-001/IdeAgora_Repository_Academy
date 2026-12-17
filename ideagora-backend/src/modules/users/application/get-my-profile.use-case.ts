import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  USER_PROFILE_REPOSITORY,
  type UserProfileRepository,
} from '../domain/user-profile-repository.js';

@Injectable()
export class GetMyProfileUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly repository: UserProfileRepository,
  ) {}

  async execute(userId: string) {
    const profile = await this.repository.getProfile(userId);
    if (!profile) {
      throw new NotFoundException('El perfil no existe.');
    }
    return profile;
  }
}
