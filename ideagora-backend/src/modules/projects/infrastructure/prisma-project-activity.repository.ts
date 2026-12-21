import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectActivityRepository as ProjectActivityPort,
  ProjectActivityEvent,
  ProjectResult,
} from '../domain/project-repository.js';
import { PrismaProjectRepositorySupport } from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectActivityRepository
  extends PrismaProjectRepositorySupport
  implements ProjectActivityPort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async listProjectActivity(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectActivityEvent[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }

    const events = await this.prisma.audit_logs.findMany({
      where: { entity_type: 'PROJECT', entity_id: projectId },
      select: {
        id: true,
        action: true,
        actor_id: true,
        actor_name: true,
        created_at: true,
      },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
    });

    return {
      ok: true,
      value: events.map((event) => ({
        id: event.id.toString(),
        action: event.action,
        actorId: event.actor_id,
        actorName: event.actor_name ?? 'Usuario',
        createdAt: event.created_at,
      })),
    };
  }
}
