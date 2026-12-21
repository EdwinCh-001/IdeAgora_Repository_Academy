import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  PROJECT_EMBEDDING_DIMENSIONS,
  type ProjectEmbedding,
  type ProjectEmbeddingIndexPort,
  type ProjectDiscoveryFilters,
} from '../application/ports/project-discovery.port.js';

@Injectable()
export class PrismaProjectEmbeddingIndex implements ProjectEmbeddingIndexPort {
  constructor(private readonly prisma: PrismaService) {}

  async getContentHashes(
    projectIds: string[],
  ): Promise<Map<string, { contentHash: string; modelId: string }>> {
    if (projectIds.length === 0) return new Map();
    const ids = Prisma.join(
      projectIds.map((projectId) => Prisma.sql`${projectId}::uuid`),
    );
    const rows = await this.prisma.$queryRaw<
      Array<{ project_id: string; content_hash: string; model_id: string }>
    >(Prisma.sql`
      SELECT project_id::text AS project_id, content_hash, model_id
      FROM project_embeddings
      WHERE project_id IN (${ids})
    `);
    return new Map(
      rows.map((row) => [
        row.project_id,
        { contentHash: row.content_hash, modelId: row.model_id },
      ]),
    );
  }

  async upsert(input: {
    projectId: string;
    contentHash: string;
    modelId: string;
    embedding: ProjectEmbedding;
  }): Promise<void> {
    const vector = this.toVector(input.embedding);
    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO project_embeddings (
        project_id,
        content_hash,
        model_id,
        embedding,
        updated_at
      )
      VALUES (
        ${input.projectId}::uuid,
        ${input.contentHash},
        ${input.modelId},
        ${vector}::vector,
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (project_id) DO UPDATE SET
        content_hash = EXCLUDED.content_hash,
        model_id = EXCLUDED.model_id,
        embedding = EXCLUDED.embedding,
        updated_at = CURRENT_TIMESTAMP
    `);
  }

  async remove(projectId: string): Promise<void> {
    await this.prisma.$executeRaw(Prisma.sql`
      DELETE FROM project_embeddings WHERE project_id = ${projectId}::uuid
    `);
  }

  async removeUnpublishedProjects(): Promise<void> {
    await this.prisma.$executeRaw(Prisma.sql`
      DELETE FROM project_embeddings AS e
      WHERE NOT EXISTS (
        SELECT 1
        FROM projects AS p
        WHERE p.id = e.project_id AND p.status = 'PUBLISHED'
      )
    `);
  }

  async search(input: {
    embedding: ProjectEmbedding;
    limit: number;
    filters?: ProjectDiscoveryFilters;
    excludeProjectIds?: string[];
  }): Promise<Array<{ projectId: string; similarity: number }>> {
    if (!Number.isInteger(input.limit) || input.limit < 1) {
      throw new RangeError('El límite de búsqueda debe ser un entero positivo.');
    }

    const vector = this.toVector(input.embedding);
    const conditions: Prisma.Sql[] = [
      Prisma.sql`p.status = 'PUBLISHED'`,
    ];
    const filters = input.filters;
    if (filters?.universityId) {
      conditions.push(
        Prisma.sql`p.university_id = ${filters.universityId}::uuid`,
      );
    }
    if (filters?.campusId) {
      conditions.push(Prisma.sql`p.campus_id = ${filters.campusId}::uuid`);
    }
    if (filters?.facultyId) {
      conditions.push(Prisma.sql`p.faculty_id = ${filters.facultyId}::uuid`);
    }
    if (filters?.careerId) {
      conditions.push(Prisma.sql`p.career_id = ${filters.careerId}::uuid`);
    }
    if (filters?.keyword) {
      conditions.push(
        Prisma.sql`p.keywords @> ${JSON.stringify([filters.keyword])}::jsonb`,
      );
    }
    if (input.excludeProjectIds?.length) {
      const excludedIds = Prisma.join(
        input.excludeProjectIds.map((projectId) =>
          Prisma.sql`${projectId}::uuid`,
        ),
      );
      conditions.push(Prisma.sql`p.id NOT IN (${excludedIds})`);
    }

    const rows = await this.prisma.$queryRaw<
      Array<{ project_id: string; similarity: number }>
    >(Prisma.sql`
      SELECT
        e.project_id::text AS project_id,
        1 - (e.embedding <=> ${vector}::vector) AS similarity
      FROM project_embeddings AS e
      INNER JOIN projects AS p ON p.id = e.project_id
      WHERE ${Prisma.join(conditions, ' AND ')}
      ORDER BY e.embedding <=> ${vector}::vector, e.project_id
      LIMIT ${input.limit}
    `);
    return rows.map(({ project_id, similarity }) => ({
      projectId: project_id,
      similarity: Number(similarity),
    }));
  }

  private toVector(embedding: ProjectEmbedding): string {
    if (
      embedding.length !== PROJECT_EMBEDDING_DIMENSIONS ||
      embedding.some((component) => !Number.isFinite(component))
    ) {
      throw new RangeError(
        `El vector debe contener ${PROJECT_EMBEDDING_DIMENSIONS} valores finitos.`,
      );
    }
    return `[${embedding.join(',')}]`;
  }
}
