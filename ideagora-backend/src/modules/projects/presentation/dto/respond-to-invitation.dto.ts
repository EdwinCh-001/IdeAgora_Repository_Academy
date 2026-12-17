import { IsIn } from 'class-validator';
import type { ProjectInvitationDecision } from '../../domain/project-repository.js';

export class RespondToInvitationDto {
  @IsIn(['ACCEPT', 'REJECT'])
  decision!: ProjectInvitationDecision;
}
