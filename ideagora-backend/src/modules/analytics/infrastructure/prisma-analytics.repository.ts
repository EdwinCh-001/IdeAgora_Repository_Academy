import { Injectable } from '@nestjs/common';
import {
  Prisma,
  entity_status,
  project_status,
  university_status,
  user_role,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  AnalyticsCareerMetric,
  AnalyticsKeywordMetric,
  AnalyticsOverview,
  AnalyticsRepository,
  AnalyticsScope,
  AnalyticsStatusCount,
  AnalyticsTopProject,
} from '../domain/analytics-repository.js';

const STATUS_ORDER: project_status[] = [
  project_status.DRAFT,
  project_status.IN_REVIEW,
  project_status.CHANGES_REQUESTED,
  project_status.APPROVED,
  project_status.REJECTED,
  project_status.PUBLISHED,
  project_status.HIDDEN,
];

interface ManagerRecord {
  id: string;
  role: user_role;
  universityId: string | null;
  campusId: string | null;
  universityName: string | null;
  universityActive: boolean;
  campusName: string | null;
}

export function analyticsProjectWhere(
  scope: AnalyticsScope,
): Prisma.projectsWhereInput {
  if (scope.type === 'GLOBAL') {
    return {};
  }
  return {
    university_id: scope.universityId ?? undefined,
    ...(scope.campusId ? { campus_id: scope.campusId } : {}),
  };
}

export function analyticsUserWhere(
  scope: AnalyticsScope,
): Prisma.usersWhereInput {
  if (scope.type === 'GLOBAL') {
    return {};
  }
  return {
    university_id: scope.universityId ?? undefined,
    ...(scope.campusId ? { campus_id: scope.campusId } : {}),
  };
}

@Injectable()
export class PrismaAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview(
    actorId: string,
    role: 'ADMIN_GLOBAL' | 'ADMIN_LOCAL' | 'STUDENT' | 'DIRECTOR',
  ): Promise<AnalyticsOverview | null> {
    const manager = await this.findManager(actorId, role);
    if (!manager) {
      return null;
    }
    const scope: AnalyticsScope =
      manager.role === user_role.ADMIN_GLOBAL
        ? { type: 'GLOBAL', universityId: null, campusId: null }
        : {
            type: 'UNIVERSITY',
            universityId: manager.universityId,
            campusId: manager.campusId,
          };
    const projectWhere = analyticsProjectWhere(scope);
    const userWhere = analyticsUserWhere(scope);

    const [
      userGroups,
      projectGroups,
      activeUniversities,
      activeCampuses,
      careers,
      keywordProjects,
      interactionTotals,
      topProjects,
    ] = await Promise.all([
      this.prisma.users.groupBy({
        by: ['status'],
        where: userWhere,
        _count: { _all: true },
      }),
      this.prisma.projects.groupBy({
        by: ['status'],
        where: projectWhere,
        _count: { _all: true },
      }),
      scope.type === 'GLOBAL'
        ? this.prisma.universities.count({
            where: { status: university_status.ACTIVE },
          })
        : Promise.resolve(manager.universityActive ? 1 : 0),
      scope.type === 'GLOBAL'
        ? this.prisma.campuses.count({
            where: { status: entity_status.ACTIVE },
          })
        : manager.campusId
          ? this.prisma.campuses.count({
              where: { id: manager.campusId, status: entity_status.ACTIVE },
            })
          : this.prisma.campuses.count({
              where: {
                university_id: manager.universityId ?? undefined,
                status: entity_status.ACTIVE,
              },
            }),
      this.topCareers(projectWhere),
      this.prisma.projects.findMany({
        where: projectWhere,
        select: { keywords: true },
      }),
      this.prisma.projects.aggregate({
        where: projectWhere,
        _sum: { view_count: true, download_count: true },
      }),
      this.prisma.projects.findMany({
        where: { ...projectWhere, status: project_status.PUBLISHED },
        select: {
          id: true,
          title: true,
          view_count: true,
          download_count: true,
          universities: { select: { name: true } },
          _count: { select: { likes: true, favorites: true } },
        },
        orderBy: [
          { likes: { _count: 'desc' } },
          { favorites: { _count: 'desc' } },
          { view_count: 'desc' },
          { download_count: 'desc' },
        ],
        take: 5,
      }),
    ]);

    const users = this.sumStatuses(userGroups);
    const byStatus = this.projectStatusCounts(projectGroups);

    return {
      scope: {
        type: scope.type,
        universityId: manager.universityId,
        universityName: manager.universityName,
        campusId: manager.campusId,
        campusName: manager.campusName,
      },
      users: {
        total: userGroups.reduce(
          (total, group) => total + group._count._all,
          0,
        ),
        active: users.ACTIVE ?? 0,
        suspended: users.SUSPENDED ?? 0,
        pending: users.PENDING_VERIFICATION ?? 0,
      },
      universities: { active: activeUniversities },
      campuses: { active: activeCampuses },
      projects: {
        total: projectGroups.reduce(
          (total, group) => total + group._count._all,
          0,
        ),
        byStatus,
      },
      topCareers: careers,
      topKeywords: this.topKeywords(keywordProjects),
      topProjects: topProjects.map(
        (project): AnalyticsTopProject => ({
          id: project.id,
          title: project.title,
          universityName: project.universities?.name ?? '',
          likeCount: project._count.likes,
          favoriteCount: project._count.favorites,
          viewCount: project.view_count,
          downloadCount: project.download_count,
        }),
      ),
      interactions: {
        views: interactionTotals._sum.view_count ?? 0,
        downloads: interactionTotals._sum.download_count ?? 0,
      },
    };
  }

  private async findManager(
    actorId: string,
    role: 'ADMIN_GLOBAL' | 'ADMIN_LOCAL' | 'STUDENT' | 'DIRECTOR',
  ): Promise<ManagerRecord | null> {
    const manager = await this.prisma.users.findFirst({
      where: { id: actorId, role, status: user_status.ACTIVE },
      select: {
        id: true,
        role: true,
        university_id: true,
        campus_id: true,
        universities: { select: { name: true, status: true } },
        campuses: {
          select: { name: true, status: true, university_id: true },
        },
      },
    });
    if (
      !manager ||
      (manager.role !== user_role.ADMIN_GLOBAL &&
        manager.role !== user_role.ADMIN_LOCAL) ||
      (manager.role === user_role.ADMIN_LOCAL && !manager.university_id) ||
      (manager.campus_id !== null &&
        manager.campuses?.university_id !== manager.university_id)
    ) {
      return null;
    }
    return {
      id: manager.id,
      role: manager.role,
      universityId: manager.university_id,
      campusId: manager.campus_id,
      universityName: manager.universities?.name ?? null,
      universityActive:
        manager.universities?.status === university_status.ACTIVE,
      campusName: manager.campuses?.name ?? null,
    };
  }

  private sumStatuses(
    groups: Array<{ status: user_status; _count: { _all: number } }>,
  ): Partial<Record<user_status, number>> {
    return groups.reduce<Partial<Record<user_status, number>>>(
      (counts, group) => ({ ...counts, [group.status]: group._count._all }),
      {},
    );
  }

  private projectStatusCounts(
    groups: Array<{ status: project_status; _count: { _all: number } }>,
  ): AnalyticsStatusCount[] {
    const counts = new Map(
      groups.map((group) => [group.status as string, group._count._all]),
    );
    return STATUS_ORDER.map((status) => ({
      status,
      count: counts.get(status) ?? 0,
    }));
  }

  private async topCareers(
    projectWhere: Prisma.projectsWhereInput,
  ): Promise<AnalyticsCareerMetric[]> {
    const grouped = await this.prisma.projects.groupBy({
      by: ['career_id'],
      where: {
        ...projectWhere,
        career_id: { not: null },
      },
      _count: { career_id: true },
      orderBy: { _count: { career_id: 'desc' } },
      take: 5,
    });
    const ids = grouped
      .map((group) => group.career_id)
      .filter((id): id is string => Boolean(id));
    if (ids.length === 0) {
      return [];
    }
    const careers = await this.prisma.careers.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    const names = new Map(careers.map((career) => [career.id, career.name]));
    return grouped.flatMap((group) => {
      const name = group.career_id ? names.get(group.career_id) : undefined;
      return group.career_id && name
        ? [
            {
              id: group.career_id,
              name,
              count: group._count.career_id,
            },
          ]
        : [];
    });
  }

  private topKeywords(
    projects: Array<{ keywords: Prisma.JsonValue }>,
  ): AnalyticsKeywordMetric[] {
    const counts = new Map<string, number>();
    for (const project of projects) {
      if (!Array.isArray(project.keywords)) {
        continue;
      }
      for (const keyword of project.keywords) {
        if (typeof keyword !== 'string') {
          continue;
        }
        const normalized = keyword.trim();
        if (!normalized) {
          continue;
        }
        counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([keyword, count]) => ({ keyword, count }))
      .sort(
        (left, right) =>
          right.count - left.count || left.keyword.localeCompare(right.keyword),
      )
      .slice(0, 8);
  }
}
