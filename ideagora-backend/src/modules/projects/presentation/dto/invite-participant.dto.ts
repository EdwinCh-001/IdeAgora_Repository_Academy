import { Transform } from 'class-transformer';
import { IsEmail, IsIn } from 'class-validator';
import type { ProjectInvitationRole } from '../../domain/project-repository.js';

export class InviteParticipantDto {
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  email!: string;

  @IsIn(['COLLABORATOR', 'DIRECTOR'])
  role!: ProjectInvitationRole;
}
