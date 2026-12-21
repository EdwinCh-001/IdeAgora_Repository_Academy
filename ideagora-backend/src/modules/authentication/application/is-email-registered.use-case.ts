import { Inject, Injectable } from '@nestjs/common';
import {
  AUTHENTICATION_REPOSITORY,
  type AuthenticationRepository,
} from '../domain/authentication-repository.js';

@Injectable()
export class IsEmailRegisteredUseCase {
  constructor(
    @Inject(AUTHENTICATION_REPOSITORY)
    private readonly repository: AuthenticationRepository,
  ) {}

  execute(email: string): Promise<boolean> {
    return this.repository.emailExists(email);
  }
}
