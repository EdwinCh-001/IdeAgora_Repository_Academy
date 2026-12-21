import { Injectable } from '@nestjs/common';
import { project_status } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectInteractionRepository as ProjectInteractionPort,
  ProjectActor,
  ProjectInteraction,
  ProjectResult,
  ProjectSummary,
} from '../domain/project-repository.js';
import {
  PrismaProjectRepositorySupport,
  summarySelect,
} from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectInteractionRepository
  extends PrismaProjectRepositorySupport
  implements ProjectInteractionPort
{
  constructor(prisma: PrismaService) {
    super(prisma);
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
        action: input.favorited ? 'PROJECT_FAVORITED' : 'PROJECT_UNFAVORITED',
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
}
