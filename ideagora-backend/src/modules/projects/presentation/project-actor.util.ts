import { UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import type { ProjectActor } from '../domain/project-repository.js';

export function getProjectActor(
  request: AuthenticatedRequest,
): ProjectActor {
  if (!request.user) {
    throw new UnauthorizedException('Inicia sesión para continuar.');
  }
  return {
    id: request.user.id,
    firstName: request.user.firstName,
    lastName: request.user.lastName,
    role: request.user.role,
    ipAddress: request.ip ?? null,
  };
}
