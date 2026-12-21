import { Injectable } from '@nestjs/common';
import {
  Prisma,
  entity_status,
  project_member_role,
  project_status,
  university_status,
  user_role,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectCatalogRepository as ProjectCatalogPort,
  ProjectLifecycleRepository as ProjectLifecyclePort,
  ProjectAcademicScopeResult,
  ProjectActor,
  ProjectCatalogFilters,
  ProjectCatalogFiltersOptions,
  ProjectCatalogPage,
  ProjectDetail,
  ProjectPublicationAction,
  ProjectResult,
  ProjectSummary,
  PublicProjectDetail,
  UpdateProjectInput,
  CreateProjectInput,
} from '../domain/project-repository.js';
import {
  PrismaProjectRepositorySupport,
  editableStatuses,
  deletedStatuses,
  summarySelect,
  detailSelect,
  publicDetailSelect,
} from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectCatalogRepository
  extends PrismaProjectRepositorySupport
  implements ProjectCatalogPort, ProjectLifecyclePort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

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
        await this.titleConflicts(transaction, input.scope, input.title, null)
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
        select: { owner_id: true, status: true, approved_at: true },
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
          : [
              project_status.DRAFT,
              project_status.IN_REVIEW,
              project_status.CHANGES_REQUESTED,
              project_status.APPROVED,
              project_status.REJECTED,
              project_status.PUBLISHED,
            ];
      if (!allowed.includes(project.status)) {
        return this.failure('INVALID_STATE');
      }
      if (
        input.action === 'PUBLISH' &&
        project.status === project_status.HIDDEN &&
        !project.approved_at
      ) {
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
          ...(input.action === 'PUBLISH' ? { published_at: input.now } : {}),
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
          input.action === 'PUBLISH' ? 'PROJECT_PUBLISHED' : 'PROJECT_HIDDEN',
        projectId: input.projectId,
        metadata: { status: nextStatus },
      });
      return { ok: true, value: this.mapSummary(updated) };
    });
  }
}
