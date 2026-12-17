import { ConflictException, Inject, Injectable } from '@nestjs/common';
import {
  PASSWORD_HASHER,
  type PasswordHasher,
} from '../../authentication/domain/authentication-repository.js';
import {
  USER_MANAGEMENT_REPOSITORY,
  type UserManagementActor,
  type UserManagementRepository,
} from '../domain/user-management-repository.js';
import {
  requireAccountStatus,
  requireConfirmedTarget,
} from './user-management.util.js';

export interface ReactivateUserInput {
  confirmationName: string;
  password: string;
  reason: string;
}

@Injectable()
export class ReactivateUserUseCase {
  constructor(
    @Inject(USER_MANAGEMENT_REPOSITORY)
    private readonly repository: UserManagementRepository,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async execute(
    targetId: string,
    input: ReactivateUserInput,
    actor: UserManagementActor,
  ) {
    const target = await requireConfirmedTarget(
      this.repository,
      actor,
      targetId,
      input.confirmationName,
      input.password,
      this.passwordHasher,
    );
    requireAccountStatus(target, 'SUSPENDED', 'reactivar');

    const reactivated = await this.repository.reactivateUser({
      actor,
      targetId,
      reason: input.reason.trim(),
      now: new Date(),
    });
    if (!reactivated) {
      throw new ConflictException(
        'La cuenta cambió mientras se procesaba la reactivación. Actualiza la lista e inténtalo nuevamente.',
      );
    }

    return reactivated;
  }
}
