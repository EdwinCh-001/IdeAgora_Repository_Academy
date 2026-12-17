import { Inject, Injectable } from '@nestjs/common';
import {
  USER_PROFILE_REPOSITORY,
  type UserProfileRepository,
} from '../domain/user-profile-repository.js';

@Injectable()
export class ListInterestOptionsUseCase {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly repository: UserProfileRepository,
  ) {}

  execute() {
    return this.repository.listInterests();
  }
}
