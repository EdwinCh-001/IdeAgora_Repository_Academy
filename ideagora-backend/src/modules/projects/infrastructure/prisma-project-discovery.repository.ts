import { Injectable } from '@nestjs/common';
import {
  Prisma,
  project_status,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectDiscoveryFilters,
  ProjectDiscoveryRepositoryPort,
  ProjectEmbeddingDocument,
  ProjectRecommendationProfile,
} from '../application/ports/project-discovery.port.js';
import {
  PrismaProjectRepositorySupport,
  summarySelect,
} from './prisma-project.repository.shared.js';

function jsonKeywords(value: Prisma.JsonValue): string[] {
  return Array.isArray(value)
    ? value.filter((keyword): keyword is string => typeof keyword === 'string')
    : [];
}

@Injectable()
export class PrismaProjectDiscoveryRepository
  extends PrismaProjectRepositorySupport
  implements ProjectDiscoveryRepositoryPort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async listPublishedProjectDocuments(): Promise<ProjectEmbeddingDocument[]> {
    const projects = await this.prisma.projects.findMany({
      where: { status: project_status.PUBLISHED },
      select: {
        id: true,
        title: true,
        description: true,
        keywords: true,
        universities: { select: { name: true } },
        campuses: { select: { name: true } },
        faculties: { select: { name: true } },
        careers: { select: { name: true } },
      },
    });

    return projects.map((project) => {
      const keywords = jsonKeywords(project.keywords);
      return {
        projectId: project.id,
        content: [
          `Título: ${project.title}`,
          `Descripción: ${project.description}`,
          keywords.length > 0 ? `Temas: ${keywords.join(', ')}` : '',
          project.careers?.name ? `Carrera: ${project.careers.name}` : '',
          project.faculties?.name ? `Facultad: ${project.faculties.name}` : '',
          project.campuses?.name ? `Sede: ${project.campuses.name}` : '',
          `Universidad: ${project.universities.name}`,
        ]
          .filter(Boolean)
          .join('\n'),
      };
    });
  }

  async listPublishedProjectsByIds(
    projectIds: string[],
    filters: ProjectDiscoveryFilters = {},
  ) {
    if (projectIds.length === 0) return [];

    const where: Prisma.projectsWhereInput = {
      id: { in: projectIds },
      status: project_status.PUBLISHED,
    };
    if (filters.universityId) where.university_id = filters.universityId;
    if (filters.campusId) where.campus_id = filters.campusId;
    if (filters.facultyId) where.faculty_id = filters.facultyId;
    if (filters.careerId) where.career_id = filters.careerId;
    if (filters.keyword) {
      where.keywords = { array_contains: [filters.keyword] };
    }

    const projects = await this.prisma.projects.findMany({
      where,
      select: summarySelect,
    });
    return projects.map((project) => this.mapSummary(project));
  }

  async getRecommendationProfile(
    userId: string,
  ): Promise<ProjectRecommendationProfile> {
    const [user, projects] = await Promise.all([
      this.prisma.users.findFirst({
        where: { id: userId, status: user_status.ACTIVE },
        select: {
          user_interests: {
            select: { interest_catalog: { select: { name: true } } },
          },
          careers: { select: { name: true } },
          faculties: { select: { name: true } },
          universities: { select: { name: true } },
        },
      }),
      this.prisma.projects.findMany({
        where: {
          OR: [
            { owner_id: userId },
            { director_id: userId },
            { members: { some: { user_id: userId } } },
          ],
        },
        select: { id: true },
      }),
    ]);

    const interests =
      user?.user_interests.map(
        ({ interest_catalog: interest }) => interest.name,
      ) ?? [];
    const profileContext = [
      interests.length > 0 ? `Intereses: ${interests.join(', ')}` : '',
      user?.careers?.name ? `Carrera: ${user.careers.name}` : '',
      user?.faculties?.name ? `Facultad: ${user.faculties.name}` : '',
      user?.universities?.name ? `Universidad: ${user.universities.name}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      content: profileContext || null,
      excludedProjectIds: projects.map(({ id }) => id),
    };
  }
}
