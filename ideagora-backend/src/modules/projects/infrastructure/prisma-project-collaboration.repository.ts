import { Injectable } from '@nestjs/common';
import {
  notification_type,
  project_invitation_role,
  project_invitation_status,
  project_member_role,
  user_role,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectCollaborationRepository as ProjectCollaborationPort,
  ProjectActor,
  ProjectInvitation,
  ProjectInvitationDecision,
  ProjectInvitationRole,
  ProjectMember,
  ProjectResult,
} from '../domain/project-repository.js';
import { PROJECT_MEMBER_LIMIT } from '../domain/project-repository.js';
import {
  PrismaProjectRepositorySupport,
  editableStatuses,
  personSelect,
  auditPersonSelect,
  type AuditActor,
  invitationSelect,
} from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectCollaborationRepository
  extends PrismaProjectRepositorySupport
  implements ProjectCollaborationPort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async inviteParticipant(input: {
    actor: ProjectActor;
    projectId: string;
    email: string;
    role: ProjectInvitationRole;
    now: Date;
  }): Promise<ProjectResult<ProjectInvitation>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: {
          owner_id: true,
          director_id: true,
          status: true,
        },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (project.owner_id !== input.actor.id) {
        return this.failure('FORBIDDEN');
      }
      if (!editableStatuses.includes(project.status)) {
        return this.failure('INVALID_STATE');
      }

      const invitedUser = await transaction.users.findFirst({
        where: {
          email: input.email,
          status: user_status.ACTIVE,
          role:
            input.role === 'DIRECTOR'
              ? user_role.DIRECTOR
              : { in: [user_role.STUDENT, user_role.DIRECTOR] },
        },
        select: personSelect,
      });
      if (!invitedUser || invitedUser.id === input.actor.id) {
        return this.failure('INVALID_INVITEE');
      }
      if (
        input.role === 'COLLABORATOR' &&
        project.director_id === invitedUser.id
      ) {
        return this.failure('INVALID_INVITEE');
      }

      const existingMember = await transaction.project_members.findUnique({
        where: {
          project_id_user_id: {
            project_id: input.projectId,
            user_id: invitedUser.id,
          },
        },
        select: { id: true },
      });
      if (existingMember) {
        return this.failure('ALREADY_INVITED');
      }

      const pendingSameRole = await transaction.project_invitations.findFirst({
        where: {
          project_id: input.projectId,
          invited_user_id: invitedUser.id,
          status: project_invitation_status.PENDING,
        },
        select: { id: true },
      });
      if (pendingSameRole) {
        return this.failure('ALREADY_INVITED');
      }

      if (input.role === 'DIRECTOR') {
        const pendingDirector = await transaction.project_invitations.findFirst(
          {
            where: {
              project_id: input.projectId,
              role: project_invitation_role.DIRECTOR,
              status: project_invitation_status.PENDING,
            },
            select: { id: true },
          },
        );
        if (project.director_id || pendingDirector) {
          return this.failure('DIRECTOR_ALREADY_ASSIGNED');
        }
      } else {
        const [memberCount, pendingCollaborators] = await Promise.all([
          transaction.project_members.count({
            where: { project_id: input.projectId },
          }),
          transaction.project_invitations.count({
            where: {
              project_id: input.projectId,
              role: project_invitation_role.COLLABORATOR,
              status: project_invitation_status.PENDING,
            },
          }),
        ]);
        if (memberCount + pendingCollaborators >= PROJECT_MEMBER_LIMIT) {
          return this.failure('MEMBER_LIMIT');
        }
      }

      const invitation = await transaction.project_invitations.create({
        data: {
          project_id: input.projectId,
          invited_user_id: invitedUser.id,
          invited_by: input.actor.id,
          role:
            input.role === 'DIRECTOR'
              ? project_invitation_role.DIRECTOR
              : project_invitation_role.COLLABORATOR,
          created_at: input.now,
        },
        select: invitationSelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_INVITATION_CREATED',
        projectId: input.projectId,
        metadata: {
          invitation_id: invitation.id,
          role: input.role,
          invited_user_id: invitedUser.id,
        },
      });
      await transaction.notifications.create({
        data: {
          user_id: invitedUser.id,
          type: notification_type.PROJECT_INVITATION,
          title: 'Nueva invitación de proyecto',
          message:
            `${input.actor.firstName} ${input.actor.lastName} te invitó a participar en "${invitation.projects.title}" como ${input.role === 'DIRECTOR' ? 'director' : 'colaborador'}.`.slice(
              0,
              500,
            ),
          entity_type: 'PROJECT',
          entity_id: input.projectId,
          created_at: input.now,
        },
      });
      return { ok: true, value: this.mapInvitation(invitation) };
    });
  }

  async listProjectInvitations(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectInvitation[]>> {
    const project = await this.prisma.projects.findUnique({
      where: { id: projectId },
      select: { owner_id: true },
    });
    if (!project) {
      return this.failure('NOT_FOUND');
    }
    if (project.owner_id !== actorId) {
      return this.failure('FORBIDDEN');
    }
    const invitations = await this.prisma.project_invitations.findMany({
      where: { project_id: projectId },
      select: invitationSelect,
      orderBy: { created_at: 'desc' },
    });
    return {
      ok: true,
      value: invitations.map((invitation) => this.mapInvitation(invitation)),
    };
  }

  async listInvitationsForUser(userId: string): Promise<ProjectInvitation[]> {
    const invitations = await this.prisma.project_invitations.findMany({
      where: { invited_user_id: userId },
      select: invitationSelect,
      orderBy: { created_at: 'desc' },
    });
    return invitations.map((invitation) => this.mapInvitation(invitation));
  }

  async cancelInvitation(input: {
    actor: ProjectActor;
    projectId: string;
    invitationId: string;
    now: Date;
  }): Promise<ProjectResult<null>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: { owner_id: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (project.owner_id !== input.actor.id) {
        return this.failure('FORBIDDEN');
      }
      const invitation = await transaction.project_invitations.findFirst({
        where: { id: input.invitationId, project_id: input.projectId },
        select: { id: true, status: true, role: true },
      });
      if (!invitation) {
        return this.failure('INVITATION_NOT_FOUND');
      }
      if (invitation.status !== project_invitation_status.PENDING) {
        return this.failure('INVITATION_NOT_PENDING');
      }
      await transaction.project_invitations.delete({
        where: { id: invitation.id },
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_INVITATION_CANCELLED',
        projectId: input.projectId,
        metadata: {
          invitation_id: invitation.id,
          role: invitation.role,
        },
      });
      return { ok: true, value: null };
    });
  }

  async respondToInvitation(input: {
    userId: string;
    invitationId: string;
    decision: ProjectInvitationDecision;
    now: Date;
  }): Promise<ProjectResult<ProjectInvitation>> {
    return this.prisma.$transaction(async (transaction) => {
      const invitation = await transaction.project_invitations.findUnique({
        where: { id: input.invitationId },
        select: {
          id: true,
          invited_user_id: true,
          role: true,
          status: true,
          project_id: true,
          invited_user: { select: auditPersonSelect },
          projects: {
            select: {
              id: true,
              status: true,
              director_id: true,
            },
          },
        },
      });
      if (!invitation) {
        return this.failure('INVITATION_NOT_FOUND');
      }
      if (invitation.invited_user_id !== input.userId) {
        return this.failure('FORBIDDEN');
      }
      if (invitation.status !== project_invitation_status.PENDING) {
        return this.failure('INVITATION_NOT_PENDING');
      }

      const responder: AuditActor = {
        id: invitation.invited_user.id,
        firstName: invitation.invited_user.first_name,
        lastName: invitation.invited_user.last_name,
        ipAddress: null,
      };

      if (input.decision === 'ACCEPT') {
        if (!editableStatuses.includes(invitation.projects.status)) {
          return this.failure('INVALID_STATE');
        }
        if (invitation.role === project_invitation_role.COLLABORATOR) {
          const existingMember = await transaction.project_members.findUnique({
            where: {
              project_id_user_id: {
                project_id: invitation.project_id,
                user_id: input.userId,
              },
            },
            select: { id: true },
          });
          if (existingMember) {
            return this.failure('ALREADY_INVITED');
          }
          const memberCount = await transaction.project_members.count({
            where: { project_id: invitation.project_id },
          });
          if (memberCount >= PROJECT_MEMBER_LIMIT) {
            return this.failure('MEMBER_LIMIT');
          }
          await transaction.project_members.create({
            data: {
              project_id: invitation.project_id,
              user_id: input.userId,
              role: project_member_role.COLLABORATOR,
              joined_at: input.now,
            },
          });
        } else {
          if (
            invitation.projects.director_id &&
            invitation.projects.director_id !== input.userId
          ) {
            return this.failure('DIRECTOR_ALREADY_ASSIGNED');
          }
          if (!invitation.projects.director_id) {
            await transaction.projects.update({
              where: { id: invitation.project_id },
              data: {
                director_id: input.userId,
                updated_at: input.now,
              },
            });
          }
        }
      }

      await transaction.project_invitations.update({
        where: { id: invitation.id },
        data: {
          status:
            input.decision === 'ACCEPT'
              ? project_invitation_status.ACCEPTED
              : project_invitation_status.REJECTED,
          responded_at: input.now,
        },
      });
      const updated = await transaction.project_invitations.findUniqueOrThrow({
        where: { id: invitation.id },
        select: invitationSelect,
      });
      await this.writeAudit(transaction, responder, {
        action:
          input.decision === 'ACCEPT'
            ? 'PROJECT_INVITATION_ACCEPTED'
            : 'PROJECT_INVITATION_REJECTED',
        projectId: invitation.project_id,
        metadata: {
          invitation_id: invitation.id,
          role: invitation.role,
        },
      });
      return { ok: true, value: this.mapInvitation(updated) };
    });
  }

  async listMembers(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectMember[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const members = await this.prisma.project_members.findMany({
      where: { project_id: projectId },
      select: {
        id: true,
        user_id: true,
        role: true,
        joined_at: true,
        users: { select: personSelect },
      },
      orderBy: { joined_at: 'asc' },
    });
    return {
      ok: true,
      value: members.map((member) => ({
        id: member.id,
        userId: member.user_id,
        role: member.role,
        joinedAt: member.joined_at,
        user: this.mapPerson(member.users),
      })),
    };
  }

  async removeMember(input: {
    actor: ProjectActor;
    projectId: string;
    memberId: string;
    now: Date;
  }): Promise<ProjectResult<null>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: { owner_id: true, status: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (project.owner_id !== input.actor.id) {
        return this.failure('FORBIDDEN');
      }
      if (!editableStatuses.includes(project.status)) {
        return this.failure('INVALID_STATE');
      }
      const member = await transaction.project_members.findFirst({
        where: {
          id: input.memberId,
          project_id: input.projectId,
          role: project_member_role.COLLABORATOR,
        },
        select: { id: true, user_id: true },
      });
      if (!member) {
        return this.failure('NOT_FOUND');
      }
      await transaction.project_members.delete({ where: { id: member.id } });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_MEMBER_REMOVED',
        projectId: input.projectId,
        metadata: {
          member_id: member.id,
          removed_user_id: member.user_id,
        },
      });
      return { ok: true, value: null };
    });
  }
}
