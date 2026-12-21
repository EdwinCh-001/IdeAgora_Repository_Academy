import { InternalServerErrorException } from '@nestjs/common';
import { Prisma, project_status } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectAcademicScope,
  ProjectDetail,
  ProjectFailureReason,
  ProjectFeedback,
  ProjectFileRecord,
  ProjectInteraction,
  ProjectInvitation,
  ProjectPerson,
  ProjectReview,
  ProjectSummary,
  PublicProjectDetail,
  StoredProjectFile,
} from '../domain/project-repository.js';

export const personSelect = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
} satisfies Prisma.usersSelect;

export const auditPersonSelect = {
  id: true,
  first_name: true,
  last_name: true,
} satisfies Prisma.usersSelect;

export const fileSelect = {
  id: true,
  file_group_id: true,
  project_id: true,
  file_name: true,
  description: true,
  mime_type: true,
  size_bytes: true,
  version: true,
  is_current: true,
  created_at: true,
  uploader: { select: personSelect },
} satisfies Prisma.project_filesSelect;

export const summarySelect = {
  id: true,
  title: true,
  description: true,
  keywords: true,
  status: true,
  owner_id: true,
  director_id: true,
  university_id: true,
  campus_id: true,
  faculty_id: true,
  career_id: true,
  created_at: true,
  updated_at: true,
  submitted_at: true,
  approved_at: true,
  published_at: true,
  view_count: true,
  download_count: true,
  owner: { select: personSelect },
  director: { select: personSelect },
  universities: { select: { name: true, acronym: true } },
  campuses: { select: { name: true } },
  faculties: { select: { name: true } },
  careers: { select: { name: true } },
  _count: {
    select: {
      members: true,
      files: { where: { is_current: true } },
      likes: true,
      favorites: true,
    },
  },
} satisfies Prisma.projectsSelect;

export const detailSelect = {
  ...summarySelect,
  director: { select: personSelect },
  members: {
    select: {
      id: true,
      user_id: true,
      role: true,
      joined_at: true,
      users: { select: personSelect },
    },
    orderBy: { joined_at: 'asc' as const },
  },
  files: {
    where: { is_current: true },
    select: fileSelect,
    orderBy: { created_at: 'desc' as const },
  },
  _count: {
    select: {
      members: true,
      files: { where: { is_current: true } },
      feedback: true,
      reviews: true,
      likes: true,
      favorites: true,
    },
  },
} satisfies Prisma.projectsSelect;

export const publicDetailSelect = {
  ...summarySelect,
  director: { select: personSelect },
  _count: {
    select: {
      members: true,
      files: { where: { is_current: true } },
      likes: true,
      favorites: true,
    },
  },
  members: {
    select: {
      id: true,
      user_id: true,
      role: true,
      joined_at: true,
      users: { select: personSelect },
    },
    orderBy: { joined_at: 'asc' as const },
  },
  files: {
    where: { is_current: true },
    select: fileSelect,
    orderBy: { created_at: 'desc' as const },
  },
} satisfies Prisma.projectsSelect;

export const invitationSelect = {
  id: true,
  project_id: true,
  role: true,
  status: true,
  created_at: true,
  responded_at: true,
  projects: { select: { title: true } },
  inviter: { select: personSelect },
  invited_user: { select: personSelect },
} satisfies Prisma.project_invitationsSelect;

export const feedbackSelect = {
  id: true,
  category: true,
  body: true,
  created_at: true,
  author: { select: personSelect },
} satisfies Prisma.project_feedbackSelect;

export const reviewSelect = {
  id: true,
  decision: true,
  comments: true,
  created_at: true,
  reviewer: { select: personSelect },
} satisfies Prisma.project_reviewsSelect;

export type SummaryRow = Prisma.projectsGetPayload<{
  select: typeof summarySelect;
}>;
export type DetailRow = Prisma.projectsGetPayload<{
  select: typeof detailSelect;
}>;
export type PublicDetailRow = Prisma.projectsGetPayload<{
  select: typeof publicDetailSelect;
}>;
export type FileRow = Prisma.project_filesGetPayload<{
  select: typeof fileSelect;
}>;
export type InvitationRow = Prisma.project_invitationsGetPayload<{
  select: typeof invitationSelect;
}>;
export type FeedbackRow = Prisma.project_feedbackGetPayload<{
  select: typeof feedbackSelect;
}>;
export type ReviewRow = Prisma.project_reviewsGetPayload<{
  select: typeof reviewSelect;
}>;

export interface AuditActor {
  id: string;
  firstName: string;
  lastName: string;
  ipAddress: string | null;
}

export interface ProjectAccessRow {
  owner_id: string;
  director_id: string | null;
  status: project_status;
  members: Array<{ id: string }>;
}

export const editableStatuses: project_status[] = [
  project_status.DRAFT,
  project_status.CHANGES_REQUESTED,
  project_status.REJECTED,
];

export const deletedStatuses: project_status[] = [project_status.HIDDEN];

export const activeProjectStatuses: project_status[] = [
  project_status.DRAFT,
  project_status.IN_REVIEW,
  project_status.CHANGES_REQUESTED,
  project_status.APPROVED,
  project_status.REJECTED,
];

export abstract class PrismaProjectRepositorySupport {
  protected constructor(protected readonly prisma: PrismaService) {}

  protected async titleConflicts(
    client: PrismaService | Prisma.TransactionClient,
    scope: ProjectAcademicScope,
    title: string,
    excludeProjectId: string | null,
  ): Promise<boolean> {
    const conflict = await client.projects.findFirst({
      where: {
        university_id: scope.universityId,
        career_id: scope.careerId,
        title: { equals: title, mode: 'insensitive' },
        ...(excludeProjectId ? { id: { not: excludeProjectId } } : {}),
      },
      select: { id: true },
    });
    return Boolean(conflict);
  }
  protected async findAccess(
    client: PrismaService | Prisma.TransactionClient,
    actorId: string,
    projectId: string,
  ): Promise<ProjectAccessRow | null> {
    return client.projects.findFirst({
      where: {
        id: projectId,
        OR: [
          { owner_id: actorId },
          { director_id: actorId },
          { members: { some: { user_id: actorId } } },
        ],
      },
      select: {
        owner_id: true,
        director_id: true,
        status: true,
        members: {
          where: { user_id: actorId },
          select: { id: true },
        },
      },
    });
  }
  protected async findEditableAccess(
    client: Prisma.TransactionClient,
    actorId: string,
    projectId: string,
  ): Promise<
    | { ok: true; projectId: string }
    | { ok: false; reason: ProjectFailureReason }
  > {
    const project = await client.projects.findUnique({
      where: { id: projectId },
      select: {
        owner_id: true,
        status: true,
        members: {
          where: { user_id: actorId },
          select: { id: true },
        },
      },
    });
    if (!project) {
      return { ok: false, reason: 'NOT_FOUND' };
    }
    const isParticipant =
      project.owner_id === actorId || project.members.length > 0;
    if (!isParticipant) {
      return { ok: false, reason: 'FORBIDDEN' };
    }
    if (!editableStatuses.includes(project.status)) {
      return { ok: false, reason: 'INVALID_STATE' };
    }
    return { ok: true, projectId };
  }
  protected async touchProject(
    client: Prisma.TransactionClient,
    projectId: string,
    now: Date,
  ): Promise<void> {
    await client.projects.update({
      where: { id: projectId },
      data: { updated_at: now },
    });
  }
  protected async writeAudit(
    client: Prisma.TransactionClient,
    actor: AuditActor,
    event: {
      action: string;
      projectId: string;
      metadata: Prisma.InputJsonObject;
    },
  ): Promise<void> {
    await client.audit_logs.create({
      data: {
        actor_id: actor.id,
        actor_name: `${actor.firstName} ${actor.lastName}`.slice(0, 200),
        action: event.action,
        entity_type: 'PROJECT',
        entity_id: event.projectId,
        metadata: event.metadata,
        ip_address: actor.ipAddress ?? undefined,
      },
    });
  }
  protected async readInteraction(
    client: Prisma.TransactionClient,
    userId: string,
    projectId: string,
  ): Promise<ProjectInteraction | null> {
    const project = await client.projects.findFirst({
      where: { id: projectId, status: project_status.PUBLISHED },
      select: {
        id: true,
        _count: {
          select: { likes: true, favorites: true },
        },
        likes: {
          where: { user_id: userId },
          select: { user_id: true },
        },
        favorites: {
          where: { user_id: userId },
          select: { user_id: true },
        },
      },
    });
    if (!project) {
      return null;
    }
    return {
      projectId: project.id,
      liked: project.likes.length > 0,
      favorited: project.favorites.length > 0,
      likeCount: project._count.likes,
      favoriteCount: project._count.favorites,
    };
  }
  protected failure(reason: ProjectFailureReason): {
    ok: false;
    reason: ProjectFailureReason;
  } {
    return { ok: false, reason };
  }
  protected mapSummary(project: SummaryRow): ProjectSummary {
    return {
      id: project.id,
      title: project.title,
      description: project.description,
      keywords: this.parseStringArray(project.keywords),
      status: project.status,
      owner: this.mapPerson(project.owner),
      directorId: project.director_id,
      director: project.director ? this.mapPerson(project.director) : null,
      memberCount: project._count.members,
      fileCount: project._count.files,
      likeCount: project._count.likes,
      favoriteCount: project._count.favorites,
      viewCount: project.view_count,
      downloadCount: project.download_count,
      universityId: project.university_id,
      universityName: project.universities?.name ?? '',
      universityAcronym: project.universities?.acronym ?? null,
      campusName: project.campuses?.name ?? null,
      facultyId: project.faculty_id,
      facultyName: project.faculties?.name ?? null,
      careerId: project.career_id,
      careerName: project.careers?.name ?? null,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
      submittedAt: project.submitted_at,
      approvedAt: project.approved_at,
      publishedAt: project.published_at,
    };
  }
  protected mapDetail(project: DetailRow): ProjectDetail {
    return {
      ...this.mapSummary(project),
      director: project.director ? this.mapPerson(project.director) : null,
      members: project.members.map((member) => ({
        id: member.id,
        userId: member.user_id,
        role: member.role,
        joinedAt: member.joined_at,
        user: this.mapPerson(member.users),
      })),
      files: project.files.map((file) => this.mapFile(file)),
      feedbackCount: project._count.feedback,
      reviewCount: project._count.reviews,
    };
  }
  protected mapPublicDetail(project: PublicDetailRow): PublicProjectDetail {
    return {
      ...this.mapSummary(project),
      director: project.director ? this.mapPerson(project.director) : null,
      members: project.members.map((member) => ({
        id: member.id,
        userId: member.user_id,
        role: member.role,
        joinedAt: member.joined_at,
        user: this.mapPerson(member.users),
      })),
      files: project.files.map((file) => this.mapFile(file)),
    };
  }
  protected mapFile(file: FileRow): ProjectFileRecord {
    return {
      id: file.id,
      groupId: file.file_group_id,
      projectId: file.project_id,
      fileName: file.file_name,
      description: file.description,
      mimeType: file.mime_type,
      sizeBytes: file.size_bytes,
      version: file.version,
      isCurrent: file.is_current,
      uploadedAt: file.created_at,
      uploadedBy: this.mapPerson(file.uploader),
    };
  }
  protected mapInvitation(invitation: InvitationRow): ProjectInvitation {
    return {
      id: invitation.id,
      projectId: invitation.project_id,
      projectTitle: invitation.projects.title,
      role: invitation.role,
      status: invitation.status,
      createdAt: invitation.created_at,
      respondedAt: invitation.responded_at,
      invitedBy: this.mapPerson(invitation.inviter),
      invitedUser: this.mapPerson(invitation.invited_user),
    };
  }
  protected mapFeedback(feedback: FeedbackRow): ProjectFeedback {
    return {
      id: feedback.id,
      category: feedback.category,
      body: feedback.body,
      createdAt: feedback.created_at,
      author: this.mapPerson(feedback.author),
    };
  }
  protected mapReview(review: ReviewRow): ProjectReview {
    return {
      id: review.id,
      decision: review.decision,
      comments: review.comments,
      createdAt: review.created_at,
      reviewer: this.mapPerson(review.reviewer),
    };
  }
  protected mapPerson(person: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
  }): ProjectPerson {
    return {
      id: person.id,
      firstName: person.first_name,
      lastName: person.last_name,
      email: person.email,
    };
  }
  protected mapStoredFile(file: {
    id: string;
    file_name: string;
    mime_type: string;
    storage_path: string;
  }): StoredProjectFile {
    return {
      id: file.id,
      fileName: file.file_name,
      mimeType: file.mime_type,
      storagePath: file.storage_path,
    };
  }
  protected parseStringArray(value: Prisma.JsonValue): string[] {
    if (
      !Array.isArray(value) ||
      !value.every((item) => typeof item === 'string')
    ) {
      throw new InternalServerErrorException(
        'Los datos guardados de palabras clave tienen un formato inválido.',
      );
    }
    return value;
  }
}
