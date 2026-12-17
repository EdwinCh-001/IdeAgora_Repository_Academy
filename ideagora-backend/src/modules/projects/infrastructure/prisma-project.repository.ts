import { Injectable, InternalServerErrorException } from '@nestjs/common';
import {
  Prisma,
  entity_status,
  notification_type,
  project_invitation_role,
  project_invitation_status,
  project_member_role,
  project_review_decision,
  project_status,
  university_status,
  user_role,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectAcademicScope,
  ProjectAcademicScopeResult,
  ProjectActor,
  ProjectCatalogFilters,
  ProjectCatalogFiltersOptions,
  ProjectCatalogPage,
  ProjectDetail,
  ProjectFailureReason,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectFileRecord,
  ProjectInteraction,
  ProjectInvitation,
  ProjectInvitationDecision,
  ProjectInvitationRole,
  ProjectMember,
  ProjectPerson,
  ProjectPublicationAction,
  ProjectRepository,
  ProjectResult,
  ProjectReview,
  ProjectReviewDecision,
  ProjectSummary,
  PublicProjectDetail,
  SavedProjectFile,
  StoredProjectFile,
  UpdateProjectInput,
  CreateProjectInput,
} from '../domain/project-repository.js';
import {
  PROJECT_FILE_LIMIT,
  PROJECT_MEMBER_LIMIT,
} from '../domain/project-repository.js';

const personSelect = {
  id: true,
  first_name: true,
  last_name: true,
  email: true,
} satisfies Prisma.usersSelect;

const auditPersonSelect = {
  id: true,
  first_name: true,
  last_name: true,
} satisfies Prisma.usersSelect;

const fileSelect = {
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

const summarySelect = {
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

const detailSelect = {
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

const publicDetailSelect = {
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

const invitationSelect = {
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

const feedbackSelect = {
  id: true,
  category: true,
  body: true,
  created_at: true,
  author: { select: personSelect },
} satisfies Prisma.project_feedbackSelect;

const reviewSelect = {
  id: true,
  decision: true,
  comments: true,
  created_at: true,
  reviewer: { select: personSelect },
} satisfies Prisma.project_reviewsSelect;

type SummaryRow = Prisma.projectsGetPayload<{ select: typeof summarySelect }>;
type DetailRow = Prisma.projectsGetPayload<{ select: typeof detailSelect }>;
type PublicDetailRow = Prisma.projectsGetPayload<{
  select: typeof publicDetailSelect;
}>;
type FileRow = Prisma.project_filesGetPayload<{ select: typeof fileSelect }>;
type InvitationRow = Prisma.project_invitationsGetPayload<{
  select: typeof invitationSelect;
}>;
type FeedbackRow = Prisma.project_feedbackGetPayload<{
  select: typeof feedbackSelect;
}>;
type ReviewRow = Prisma.project_reviewsGetPayload<{
  select: typeof reviewSelect;
}>;

interface AuditActor {
  id: string;
  firstName: string;
  lastName: string;
  ipAddress: string | null;
}

interface ProjectAccessRow {
  owner_id: string;
  director_id: string | null;
  status: project_status;
  members: Array<{ id: string }>;
}

const editableStatuses: project_status[] = [
  project_status.DRAFT,
  project_status.CHANGES_REQUESTED,
  project_status.REJECTED,
];

const deletedStatuses: project_status[] = [
  project_status.DRAFT,
  project_status.CHANGES_REQUESTED,
  project_status.REJECTED,
];

const activeProjectStatuses: project_status[] = [
  project_status.DRAFT,
  project_status.IN_REVIEW,
  project_status.CHANGES_REQUESTED,
  project_status.APPROVED,
  project_status.REJECTED,
];

@Injectable()
export class PrismaProjectRepository implements ProjectRepository {
  constructor(private readonly prisma: PrismaService) {}

  async resolveAcademicScope(
    actorId: string,
    facultyId: string | null,
    careerId: string | null,
  ): Promise<ProjectAcademicScopeResult> {
    const actor = await this.prisma.users.findFirst({
      where: {
        id: actorId,
        status: user_status.ACTIVE,
        role: { in: [user_role.STUDENT, user_role.DIRECTOR] },
      },
      select: {
        university_id: true,
        campus_id: true,
        faculty_id: true,
        career_id: true,
        universities: { select: { name: true, status: true } },
        campuses: { select: { name: true } },
        faculties: { select: { name: true } },
        careers: { select: { name: true } },
      },
    });
    if (
      !actor?.university_id ||
      actor.universities?.status !== university_status.ACTIVE
    ) {
      return { ok: false, reason: 'NO_ACADEMIC_SCOPE' };
    }

    const requestedFacultyId = facultyId ?? actor.faculty_id;
    const requestedCareerId = careerId ?? actor.career_id;
    let resolvedFacultyId = requestedFacultyId;
    let resolvedCareerId = requestedCareerId;
    let facultyName: string | null = actor.faculties?.name ?? null;
    let careerName: string | null = actor.careers?.name ?? null;
    let facultyCampusId: string | null = null;

    if (requestedCareerId) {
      const career = await this.prisma.careers.findFirst({
        where: { id: requestedCareerId, status: entity_status.ACTIVE },
        select: {
          name: true,
          faculty_id: true,
          faculties: {
            select: {
              name: true,
              university_id: true,
              campus_id: true,
              status: true,
            },
          },
        },
      });
      if (
        !career ||
        career.faculties.university_id !== actor.university_id ||
        career.faculties.status !== entity_status.ACTIVE ||
        (requestedFacultyId && requestedFacultyId !== career.faculty_id) ||
        (actor.campus_id &&
          career.faculties.campus_id &&
          career.faculties.campus_id !== actor.campus_id)
      ) {
        return { ok: false, reason: 'INVALID_CAREER' };
      }
      resolvedFacultyId = career.faculty_id;
      facultyName = career.faculties.name;
      careerName = career.name;
      facultyCampusId = career.faculties.campus_id;
    } else if (requestedFacultyId) {
      const faculty = await this.prisma.faculties.findFirst({
        where: {
          id: requestedFacultyId,
          status: entity_status.ACTIVE,
          university_id: actor.university_id,
        },
        select: { name: true, campus_id: true },
      });
      if (
        !faculty ||
        (actor.campus_id &&
          faculty.campus_id &&
          faculty.campus_id !== actor.campus_id)
      ) {
        return { ok: false, reason: 'INVALID_FACULTY' };
      }
      facultyName = faculty.name;
      careerName = null;
      resolvedCareerId = null;
      facultyCampusId = faculty.campus_id;
    } else {
      resolvedFacultyId = null;
      resolvedCareerId = null;
      facultyName = null;
      careerName = null;
    }

    const campusId = facultyCampusId ?? actor.campus_id;
    let campusName = actor.campuses?.name ?? null;
    if (campusId && campusId !== actor.campus_id) {
      const campus = await this.prisma.campuses.findUnique({
        where: { id: campusId },
        select: { name: true },
      });
      campusName = campus?.name ?? null;
    }

    return {
      ok: true,
      scope: {
        universityId: actor.university_id,
        campusId,
        facultyId: resolvedFacultyId ?? null,
        careerId: resolvedCareerId ?? null,
      },
      names: {
        universityName: actor.universities.name,
        campusName,
        facultyName,
        careerName,
      },
    };
  }

  async createProject(
    input: CreateProjectInput,
  ): Promise<ProjectResult<ProjectDetail>> {
    return this.prisma.$transaction(async (transaction) => {
      if (
        await this.titleConflicts(
          transaction,
          input.scope,
          input.title,
          null,
        )
      ) {
        return this.failure('TITLE_CONFLICT');
      }

      const project = await transaction.projects.create({
        data: {
          owner_id: input.actor.id,
          university_id: input.scope.universityId,
          campus_id: input.scope.campusId,
          faculty_id: input.scope.facultyId,
          career_id: input.scope.careerId,
          title: input.title,
          description: input.description,
          keywords: input.keywords,
          created_at: input.now,
          updated_at: input.now,
          members: {
            create: {
              user_id: input.actor.id,
              role: project_member_role.OWNER,
              joined_at: input.now,
            },
          },
        },
        select: detailSelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_CREATED',
        projectId: project.id,
        metadata: { status: project_status.DRAFT, title: project.title },
      });
      return { ok: true, value: this.mapDetail(project) };
    });
  }

  async listProjectsForUser(userId: string): Promise<ProjectSummary[]> {
    const projects = await this.prisma.projects.findMany({
      where: {
        OR: [
          { owner_id: userId },
          { director_id: userId },
          { members: { some: { user_id: userId } } },
        ],
      },
      select: summarySelect,
      orderBy: { updated_at: 'desc' },
    });
    return projects.map((project) => this.mapSummary(project));
  }

  async findProjectForActor(
    actorId: string,
    projectId: string,
  ): Promise<ProjectDetail | null> {
    const project = await this.prisma.projects.findFirst({
      where: {
        id: projectId,
        OR: [
          { owner_id: actorId },
          { director_id: actorId },
          { members: { some: { user_id: actorId } } },
        ],
      },
      select: detailSelect,
    });
    return project ? this.mapDetail(project) : null;
  }

  async findProjectForPublic(
    projectId: string,
  ): Promise<PublicProjectDetail | null> {
    const project = await this.prisma.projects.findFirst({
      where: { id: projectId, status: project_status.PUBLISHED },
      select: publicDetailSelect,
    });
    return project ? this.mapPublicDetail(project) : null;
  }

  async listPublicProjects(
    filters: ProjectCatalogFilters,
  ): Promise<ProjectCatalogPage> {
    const where: Prisma.projectsWhereInput = {
      status: project_status.PUBLISHED,
    };
    if (filters.universityId) {
      where.university_id = filters.universityId;
    }
    if (filters.campusId) {
      where.campus_id = filters.campusId;
    }
    if (filters.facultyId) {
      where.faculty_id = filters.facultyId;
    }
    if (filters.careerId) {
      where.career_id = filters.careerId;
    }
    if (filters.q) {
      where.OR = [
        { title: { contains: filters.q, mode: 'insensitive' } },
        { description: { contains: filters.q, mode: 'insensitive' } },
      ];
    }
    if (filters.keyword) {
      where.keywords = { array_contains: [filters.keyword] };
    }

    const orderBy: Prisma.projectsOrderByWithRelationInput =
      filters.sort === 'title'
        ? { title: 'asc' }
        : filters.sort === 'oldest'
          ? { published_at: 'asc' }
          : { published_at: 'desc' };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.projects.findMany({
        where,
        select: summarySelect,
        orderBy,
        skip: (filters.page - 1) * filters.pageSize,
        take: filters.pageSize,
      }),
      this.prisma.projects.count({ where }),
    ]);

    return {
      items: items.map((project) => this.mapSummary(project)),
      page: filters.page,
      pageSize: filters.pageSize,
      total,
      totalPages: Math.ceil(total / filters.pageSize),
    };
  }

  async listPublicProjectFilters(): Promise<ProjectCatalogFiltersOptions> {
    const publishedProjects = {
      projects: { some: { status: project_status.PUBLISHED } },
    };
    const [universities, faculties, careers] = await Promise.all([
      this.prisma.universities.findMany({
        where: publishedProjects,
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.faculties.findMany({
        where: publishedProjects,
        select: { id: true, name: true, university_id: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.careers.findMany({
        where: publishedProjects,
        select: { id: true, name: true, faculty_id: true },
        orderBy: { name: 'asc' },
      }),
    ]);

    return {
      universities,
      faculties: faculties.map(({ id, name, university_id }) => ({
        id,
        name,
        universityId: university_id,
      })),
      careers: careers.map(({ id, name, faculty_id }) => ({
        id,
        name,
        facultyId: faculty_id,
      })),
    };
  }

  async findProjectInteraction(
    userId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectInteraction>> {
    return this.prisma.$transaction(async (transaction) => {
      const interaction = await this.readInteraction(
        transaction,
        userId,
        projectId,
      );
      return interaction
        ? { ok: true, value: interaction }
        : this.failure('NOT_FOUND');
    });
  }

  async setProjectLike(input: {
    actor: ProjectActor;
    projectId: string;
    liked: boolean;
    now: Date;
  }): Promise<ProjectResult<ProjectInteraction>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findFirst({
        where: {
          id: input.projectId,
          status: project_status.PUBLISHED,
        },
        select: { id: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }

      if (input.liked) {
        await transaction.project_likes.upsert({
          where: {
            project_id_user_id: {
              project_id: input.projectId,
              user_id: input.actor.id,
            },
          },
          create: {
            project_id: input.projectId,
            user_id: input.actor.id,
            created_at: input.now,
          },
          update: {},
        });
      } else {
        await transaction.project_likes.deleteMany({
          where: {
            project_id: input.projectId,
            user_id: input.actor.id,
          },
        });
      }

      await this.writeAudit(transaction, input.actor, {
        action: input.liked ? 'PROJECT_LIKED' : 'PROJECT_UNLIKED',
        projectId: input.projectId,
        metadata: { liked: input.liked },
      });

      const interaction = await this.readInteraction(
        transaction,
        input.actor.id,
        input.projectId,
      );
      return interaction
        ? { ok: true, value: interaction }
        : this.failure('NOT_FOUND');
    });
  }

  async setProjectFavorite(input: {
    actor: ProjectActor;
    projectId: string;
    favorited: boolean;
    now: Date;
  }): Promise<ProjectResult<ProjectInteraction>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findFirst({
        where: {
          id: input.projectId,
          status: project_status.PUBLISHED,
        },
        select: { id: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }

      if (input.favorited) {
        await transaction.project_favorites.upsert({
          where: {
            project_id_user_id: {
              project_id: input.projectId,
              user_id: input.actor.id,
            },
          },
          create: {
            project_id: input.projectId,
            user_id: input.actor.id,
            created_at: input.now,
          },
          update: {},
        });
      } else {
        await transaction.project_favorites.deleteMany({
          where: {
            project_id: input.projectId,
            user_id: input.actor.id,
          },
        });
      }

      await this.writeAudit(transaction, input.actor, {
        action: input.favorited
          ? 'PROJECT_FAVORITED'
          : 'PROJECT_UNFAVORITED',
        projectId: input.projectId,
        metadata: { favorited: input.favorited },
      });

      const interaction = await this.readInteraction(
        transaction,
        input.actor.id,
        input.projectId,
      );
      return interaction
        ? { ok: true, value: interaction }
        : this.failure('NOT_FOUND');
    });
  }

  async listFavoriteProjects(userId: string): Promise<ProjectSummary[]> {
    const projects = await this.prisma.projects.findMany({
      where: {
        status: project_status.PUBLISHED,
        favorites: { some: { user_id: userId } },
      },
      select: summarySelect,
      orderBy: { published_at: 'desc' },
    });
    return projects.map((project) => this.mapSummary(project));
  }

  async listLikedProjects(userId: string): Promise<ProjectSummary[]> {
    const projects = await this.prisma.projects.findMany({
      where: {
        status: project_status.PUBLISHED,
        likes: { some: { user_id: userId } },
      },
      select: summarySelect,
      orderBy: { published_at: 'desc' },
    });
    return projects.map((project) => this.mapSummary(project));
  }

  async updateProject(
    input: UpdateProjectInput,
  ): Promise<ProjectResult<ProjectSummary>> {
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
      if (
        await this.titleConflicts(
          transaction,
          input.scope,
          input.title,
          input.projectId,
        )
      ) {
        return this.failure('TITLE_CONFLICT');
      }

      const changed = await transaction.projects.updateMany({
        where: {
          id: input.projectId,
          owner_id: input.actor.id,
          status: { in: editableStatuses },
        },
        data: {
          university_id: input.scope.universityId,
          campus_id: input.scope.campusId,
          faculty_id: input.scope.facultyId,
          career_id: input.scope.careerId,
          title: input.title,
          description: input.description,
          keywords: input.keywords,
          updated_at: input.now,
        },
      });
      if (changed.count !== 1) {
        return this.failure('INVALID_STATE');
      }

      const updated = await transaction.projects.findUniqueOrThrow({
        where: { id: input.projectId },
        select: summarySelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_UPDATED',
        projectId: input.projectId,
        metadata: { title: updated.title },
      });
      return { ok: true, value: this.mapSummary(updated) };
    });
  }

  async deleteProject(input: {
    actor: ProjectActor;
    projectId: string;
  }): Promise<ProjectResult<{ storagePaths: string[] }>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: { owner_id: true, status: true, title: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (project.owner_id !== input.actor.id) {
        return this.failure('FORBIDDEN');
      }
      if (!deletedStatuses.includes(project.status)) {
        return this.failure('INVALID_STATE');
      }

      const files = await transaction.project_files.findMany({
        where: { project_id: input.projectId },
        select: { storage_path: true },
      });
      const deleted = await transaction.projects.deleteMany({
        where: {
          id: input.projectId,
          owner_id: input.actor.id,
          status: { in: deletedStatuses },
        },
      });
      if (deleted.count !== 1) {
        return this.failure('INVALID_STATE');
      }
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_DELETED',
        projectId: input.projectId,
        metadata: {
          title: project.title,
          file_count: files.length,
        },
      });
      return {
        ok: true,
        value: { storagePaths: files.map((file) => file.storage_path) },
      };
    });
  }

  async submitProject(input: {
    actor: ProjectActor;
    projectId: string;
    now: Date;
  }): Promise<ProjectResult<ProjectSummary>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: {
          owner_id: true,
          status: true,
          director_id: true,
          _count: {
            select: { files: { where: { is_current: true } } },
          },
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
      if (!project.director_id) {
        return this.failure('DIRECTOR_REQUIRED');
      }
      if (project._count.files === 0) {
        return this.failure('FILES_REQUIRED');
      }

      const changed = await transaction.projects.updateMany({
        where: {
          id: input.projectId,
          owner_id: input.actor.id,
          status: { in: editableStatuses },
        },
        data: {
          status: project_status.IN_REVIEW,
          submitted_at: input.now,
          approved_at: null,
          published_at: null,
          updated_at: input.now,
        },
      });
      if (changed.count !== 1) {
        return this.failure('INVALID_STATE');
      }

      const updated = await transaction.projects.findUniqueOrThrow({
        where: { id: input.projectId },
        select: summarySelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_SUBMITTED',
        projectId: input.projectId,
        metadata: { status: project_status.IN_REVIEW },
      });
      return { ok: true, value: this.mapSummary(updated) };
    });
  }

  async changePublication(input: {
    actor: ProjectActor;
    projectId: string;
    action: ProjectPublicationAction;
    now: Date;
  }): Promise<ProjectResult<ProjectSummary>> {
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

      const allowed: project_status[] =
        input.action === 'PUBLISH'
          ? [project_status.APPROVED, project_status.HIDDEN]
          : [project_status.PUBLISHED];
      if (!allowed.includes(project.status)) {
        return this.failure('INVALID_STATE');
      }

      const nextStatus =
        input.action === 'PUBLISH'
          ? project_status.PUBLISHED
          : project_status.HIDDEN;
      const changed = await transaction.projects.updateMany({
        where: {
          id: input.projectId,
          owner_id: input.actor.id,
          status: { in: allowed },
        },
        data: {
          status: nextStatus,
          ...(input.action === 'PUBLISH'
            ? { published_at: input.now }
            : {}),
          updated_at: input.now,
        },
      });
      if (changed.count !== 1) {
        return this.failure('INVALID_STATE');
      }

      const updated = await transaction.projects.findUniqueOrThrow({
        where: { id: input.projectId },
        select: summarySelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action:
          input.action === 'PUBLISH'
            ? 'PROJECT_PUBLISHED'
            : 'PROJECT_HIDDEN',
        projectId: input.projectId,
        metadata: { status: nextStatus },
      });
      return { ok: true, value: this.mapSummary(updated) };
    });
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

      const pendingSameRole =
        await transaction.project_invitations.findFirst({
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
        const pendingDirector =
          await transaction.project_invitations.findFirst({
            where: {
              project_id: input.projectId,
              role: project_invitation_role.DIRECTOR,
              status: project_invitation_status.PENDING,
            },
            select: { id: true },
          });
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
        if (
          memberCount + pendingCollaborators >=
          PROJECT_MEMBER_LIMIT
        ) {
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
          message: `${input.actor.firstName} ${input.actor.lastName} te invitó a participar en "${invitation.projects.title}" como ${input.role === 'DIRECTOR' ? 'director' : 'colaborador'}.`.slice(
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
      value: invitations.map((invitation) =>
        this.mapInvitation(invitation),
      ),
    };
  }

  async listInvitationsForUser(
    userId: string,
  ): Promise<ProjectInvitation[]> {
    const invitations = await this.prisma.project_invitations.findMany({
      where: { invited_user_id: userId },
      select: invitationSelect,
      orderBy: { created_at: 'desc' },
    });
    return invitations.map((invitation) =>
      this.mapInvitation(invitation),
    );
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
          const existingMember =
            await transaction.project_members.findUnique({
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

  async createFile(input: {
    actor: ProjectActor;
    projectId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findEditableAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (access.ok === false) {
        return this.failure(access.reason);
      }
      const fileCount = await transaction.project_files.count({
        where: { project_id: input.projectId, is_current: true },
      });
      if (fileCount >= PROJECT_FILE_LIMIT) {
        return this.failure('FILE_LIMIT');
      }
      const file = await transaction.project_files.create({
        data: {
          project_id: input.projectId,
          uploaded_by: input.actor.id,
          file_name: input.file.fileName,
          description: input.description,
          storage_path: input.file.storagePath,
          mime_type: input.file.mimeType,
          extension: input.file.extension,
          size_bytes: input.file.sizeBytes,
          version: 1,
          is_current: true,
          created_at: input.now,
        },
        select: fileSelect,
      });
      await this.touchProject(transaction, input.projectId, input.now);
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FILE_UPLOADED',
        projectId: input.projectId,
        metadata: {
          file_id: file.id,
          file_name: file.file_name,
          version: file.version,
        },
      });
      return { ok: true, value: this.mapFile(file) };
    });
  }

  async createFileVersion(input: {
    actor: ProjectActor;
    projectId: string;
    fileId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findEditableAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (access.ok === false) {
        return this.failure(access.reason);
      }
      const current = await transaction.project_files.findFirst({
        where: { id: input.fileId, project_id: input.projectId },
        select: {
          id: true,
          file_group_id: true,
          version: true,
          is_current: true,
          file_name: true,
        },
      });
      if (!current) {
        return this.failure('NOT_FOUND');
      }
      if (!current.is_current) {
        return this.failure('FILE_VERSION_CONFLICT');
      }
      const replaced = await transaction.project_files.updateMany({
        where: { id: current.id, is_current: true },
        data: { is_current: false },
      });
      if (replaced.count !== 1) {
        return this.failure('FILE_VERSION_CONFLICT');
      }
      const file = await transaction.project_files.create({
        data: {
          project_id: input.projectId,
          file_group_id: current.file_group_id,
          uploaded_by: input.actor.id,
          file_name: input.file.fileName,
          description: input.description ?? null,
          storage_path: input.file.storagePath,
          mime_type: input.file.mimeType,
          extension: input.file.extension,
          size_bytes: input.file.sizeBytes,
          version: current.version + 1,
          is_current: true,
          created_at: input.now,
        },
        select: fileSelect,
      });
      await this.touchProject(transaction, input.projectId, input.now);
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FILE_VERSION_CREATED',
        projectId: input.projectId,
        metadata: {
          file_id: file.id,
          file_group_id: current.file_group_id,
          file_name: file.file_name,
          version: file.version,
          previous_file_name: current.file_name,
        },
      });
      return { ok: true, value: this.mapFile(file) };
    });
  }

  async listFiles(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const files = await this.prisma.project_files.findMany({
      where: { project_id: projectId, is_current: true },
      select: fileSelect,
      orderBy: { created_at: 'desc' },
    });
    return { ok: true, value: files.map((file) => this.mapFile(file)) };
  }

  async listFileVersions(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const file = await this.prisma.project_files.findFirst({
      where: { id: fileId, project_id: projectId },
      select: { file_group_id: true },
    });
    if (!file) {
      return this.failure('NOT_FOUND');
    }
    const versions = await this.prisma.project_files.findMany({
      where: {
        project_id: projectId,
        file_group_id: file.file_group_id,
      },
      select: fileSelect,
      orderBy: { version: 'desc' },
    });
    return {
      ok: true,
      value: versions.map((version) => this.mapFile(version)),
    };
  }

  async findFileForDownload(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return null;
    }
    const file = await this.prisma.project_files.findFirst({
      where: { id: fileId, project_id: projectId },
      select: {
        id: true,
        file_name: true,
        mime_type: true,
        storage_path: true,
      },
    });
    return file ? this.mapStoredFile(file) : null;
  }

  async findPublicFileForDownload(
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null> {
    const file = await this.prisma.project_files.findFirst({
      where: {
        id: fileId,
        project_id: projectId,
        is_current: true,
        projects: { is: { status: project_status.PUBLISHED } },
      },
      select: {
        id: true,
        file_name: true,
        mime_type: true,
        storage_path: true,
      },
    });
    return file ? this.mapStoredFile(file) : null;
  }

  async registerProjectView(projectId: string): Promise<void> {
    await this.prisma.projects.updateMany({
      where: { id: projectId, status: project_status.PUBLISHED },
      data: { view_count: { increment: 1 } },
    });
  }

  async registerProjectDownload(projectId: string): Promise<void> {
    await this.prisma.projects.updateMany({
      where: { id: projectId, status: project_status.PUBLISHED },
      data: { download_count: { increment: 1 } },
    });
  }

  async addFeedback(input: {
    actor: ProjectActor;
    projectId: string;
    category: ProjectFeedbackCategory;
    body: string;
    now: Date;
  }): Promise<ProjectResult<ProjectFeedback>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (!access) {
        return this.failure('NOT_FOUND');
      }
      if (!activeProjectStatuses.includes(access.status)) {
        return this.failure('INVALID_STATE');
      }
      const feedback = await transaction.project_feedback.create({
        data: {
          project_id: input.projectId,
          author_id: input.actor.id,
          category: input.category,
          body: input.body,
          created_at: input.now,
        },
        select: feedbackSelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FEEDBACK_ADDED',
        projectId: input.projectId,
        metadata: {
          feedback_id: feedback.id,
          category: input.category,
        },
      });
      return { ok: true, value: this.mapFeedback(feedback) };
    });
  }

  async listFeedback(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFeedback[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const feedback = await this.prisma.project_feedback.findMany({
      where: { project_id: projectId },
      select: feedbackSelect,
      orderBy: { created_at: 'asc' },
    });
    return {
      ok: true,
      value: feedback.map((entry) => this.mapFeedback(entry)),
    };
  }

  async addReview(input: {
    actor: ProjectActor;
    projectId: string;
    decision: ProjectReviewDecision;
    comments: string;
    now: Date;
  }): Promise<ProjectResult<ProjectReview>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: {
          id: true,
          title: true,
          owner_id: true,
          status: true,
          director_id: true,
          _count: {
            select: { files: { where: { is_current: true } } },
          },
        },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (
        input.actor.role !== 'DIRECTOR' ||
        project.director_id !== input.actor.id
      ) {
        return this.failure('FORBIDDEN');
      }
      if (project.status !== project_status.IN_REVIEW) {
        return this.failure('INVALID_STATE');
      }
      if (
        input.decision === 'APPROVED' &&
        project._count.files === 0
      ) {
        return this.failure('FILES_REQUIRED');
      }

      const review = await transaction.project_reviews.create({
        data: {
          project_id: input.projectId,
          reviewer_id: input.actor.id,
          decision:
            input.decision === 'APPROVED'
              ? project_review_decision.APPROVED
              : input.decision === 'CHANGES_REQUESTED'
                ? project_review_decision.CHANGES_REQUESTED
                : project_review_decision.REJECTED,
          comments: input.comments,
          created_at: input.now,
        },
        select: reviewSelect,
      });
      const nextStatus =
        input.decision === 'APPROVED'
          ? project_status.APPROVED
          : input.decision === 'CHANGES_REQUESTED'
            ? project_status.CHANGES_REQUESTED
            : project_status.REJECTED;
      const changed = await transaction.projects.updateMany({
        where: {
          id: input.projectId,
          director_id: input.actor.id,
          status: project_status.IN_REVIEW,
        },
        data: {
          status: nextStatus,
          approved_at:
            input.decision === 'APPROVED' ? input.now : null,
          updated_at: input.now,
        },
      });
      if (changed.count !== 1) {
        return this.failure('INVALID_STATE');
      }
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_REVIEW_RECORDED',
        projectId: input.projectId,
        metadata: {
          review_id: review.id,
          decision: input.decision,
          status: nextStatus,
        },
      });
      await transaction.notifications.create({
        data: {
          user_id: project.owner_id,
          type: notification_type.PROJECT_REVIEW_DECISION,
          title:
            input.decision === 'APPROVED'
              ? 'Proyecto aprobado'
              : input.decision === 'CHANGES_REQUESTED'
                ? 'Cambios solicitados en tu proyecto'
                : 'Proyecto rechazado',
          message:
            input.decision === 'APPROVED'
              ? `Tu proyecto "${project.title}" fue aprobado por el director y ya puede publicarse.`
              : input.decision === 'CHANGES_REQUESTED'
                ? `El director solicitó cambios en "${project.title}". Revisa la retroalimentación.`
                : `Tu proyecto "${project.title}" fue rechazado. Revisa los comentarios del director.`,
          entity_type: 'PROJECT',
          entity_id: input.projectId,
          created_at: input.now,
        },
      });
      return { ok: true, value: this.mapReview(review) };
    });
  }

  async listReviews(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectReview[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const reviews = await this.prisma.project_reviews.findMany({
      where: { project_id: projectId },
      select: reviewSelect,
      orderBy: { created_at: 'asc' },
    });
    return { ok: true, value: reviews.map((review) => this.mapReview(review)) };
  }

  private async titleConflicts(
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
        ...(excludeProjectId
          ? { id: { not: excludeProjectId } }
          : {}),
      },
      select: { id: true },
    });
    return Boolean(conflict);
  }

  private async findAccess(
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

  private async findEditableAccess(
    client: Prisma.TransactionClient,
    actorId: string,
    projectId: string,
  ): Promise<
    { ok: true; projectId: string } | { ok: false; reason: ProjectFailureReason }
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

  private async touchProject(
    client: Prisma.TransactionClient,
    projectId: string,
    now: Date,
  ): Promise<void> {
    await client.projects.update({
      where: { id: projectId },
      data: { updated_at: now },
    });
  }

  private async writeAudit(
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

  private async readInteraction(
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

  private failure(reason: ProjectFailureReason): {
    ok: false;
    reason: ProjectFailureReason;
  } {
    return { ok: false, reason };
  }

  private mapSummary(project: SummaryRow): ProjectSummary {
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

  private mapDetail(project: DetailRow): ProjectDetail {
    return {
      ...this.mapSummary(project),
      director: project.director
        ? this.mapPerson(project.director)
        : null,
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

  private mapPublicDetail(project: PublicDetailRow): PublicProjectDetail {
    return {
      ...this.mapSummary(project),
      director: project.director
        ? this.mapPerson(project.director)
        : null,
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

  private mapFile(file: FileRow): ProjectFileRecord {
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

  private mapInvitation(invitation: InvitationRow): ProjectInvitation {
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

  private mapFeedback(feedback: FeedbackRow): ProjectFeedback {
    return {
      id: feedback.id,
      category: feedback.category,
      body: feedback.body,
      createdAt: feedback.created_at,
      author: this.mapPerson(feedback.author),
    };
  }

  private mapReview(review: ReviewRow): ProjectReview {
    return {
      id: review.id,
      decision: review.decision,
      comments: review.comments,
      createdAt: review.created_at,
      reviewer: this.mapPerson(review.reviewer),
    };
  }

  private mapPerson(person: {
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

  private mapStoredFile(file: {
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

  private parseStringArray(value: Prisma.JsonValue): string[] {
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
