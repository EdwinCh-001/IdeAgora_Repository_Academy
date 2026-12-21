import type { Request } from 'express';
import type { AuthenticatedUser } from '../domain/authenticated-user.js';

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
