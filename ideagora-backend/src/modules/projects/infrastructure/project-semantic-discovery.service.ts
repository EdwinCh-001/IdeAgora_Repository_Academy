import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_DISCOVERY_REPOSITORY,
  PROJECT_EMBEDDING_INDEX,
  PROJECT_EMBEDDING_PROVIDER,
  type ProjectDiscoveryRepositoryPort,
  type ProjectEmbeddingIndexPort,
  type ProjectEmbeddingProviderPort,
  type ProjectRecommendationPort,
  type ProjectRecommendationQuery,
  type ProjectRecommendationResult,
  type ProjectSemanticMatch,
  type ProjectSemanticSearchPort,
  type ProjectSemanticSearchQuery,
} from '../application/ports/project-discovery.port.js';

const indexingBatchSize = 24;
const recommendationCandidateLimit = 100;

@Injectable()
export class ProjectSemanticDiscoveryService
  implements ProjectSemanticSearchPort, ProjectRecommendationPort
{
  constructor(
    @Inject(PROJECT_DISCOVERY_REPOSITORY)
    private readonly repository: ProjectDiscoveryRepositoryPort,
    @Inject(PROJECT_EMBEDDING_PROVIDER)
    private readonly embeddingProvider: ProjectEmbeddingProviderPort,
    @Inject(PROJECT_EMBEDDING_INDEX)
    private readonly embeddingIndex: ProjectEmbeddingIndexPort,
  ) {}

  async search(
    query: ProjectSemanticSearchQuery,
  ): Promise<ProjectSemanticMatch[]> {
    const text = query.text.trim();
    await this.indexPublishedProjects();
    const embedding = await this.embeddingProvider.embed(
      text,
      'search_query',
    );
    const matches = await this.embeddingIndex.search({
      embedding,
      limit: query.limit,
      filters: query.filters,
    });
    return this.loadRankedProjects(matches, query.filters);
  }

  async recommend(
    query: ProjectRecommendationQuery,
  ): Promise<ProjectRecommendationResult> {
    const profile = await this.repository.getRecommendationProfile(
      query.userId,
    );
    if (!profile.content) return { items: [], profileReady: false };

    await this.indexPublishedProjects();
    const embedding = await this.embeddingProvider.embed(
      profile.content,
      'search_query',
    );
    const excludedProjectIds = new Set([
      ...profile.excludedProjectIds,
      ...(query.excludeProjectIds ?? []),
    ]);
    const matches = await this.embeddingIndex.search({
      embedding,
      limit: Math.min(query.limit * 5, recommendationCandidateLimit),
      excludeProjectIds: [...excludedProjectIds],
    });
    const rankedProjects = await this.loadRankedProjects(
      matches,
      undefined,
    );
    return {
      items: rankedProjects.slice(0, query.limit),
      profileReady: true,
    };
  }

  private async indexPublishedProjects(): Promise<void> {
    const documents = await this.repository.listPublishedProjectDocuments();
    const indexedHashes = await this.embeddingIndex.getContentHashes(
      documents.map(({ projectId }) => projectId),
    );
    const modelId = this.embeddingProvider.modelId;
    const outdatedDocuments = documents.filter((document) => {
      const indexed = indexedHashes.get(document.projectId);
      return (
        !indexed ||
        indexed.contentHash !== this.contentHash(document.content, modelId) ||
        indexed.modelId !== modelId
      );
    });

    for (let offset = 0; offset < outdatedDocuments.length; offset += indexingBatchSize) {
      const batch = outdatedDocuments.slice(
        offset,
        offset + indexingBatchSize,
      );
      const embeddings = await this.embeddingProvider.embedMany(
        batch.map(({ content }) => content),
        'search_document',
      );
      if (embeddings.length !== batch.length) {
        throw new Error('El proveedor devolvió un número incorrecto de embeddings.');
      }
      await Promise.all(
        batch.map(async (document, index) => {
          const embedding = embeddings[index];
          if (!embedding) {
            throw new Error('Falta el embedding para un documento publicado.');
          }
          await this.embeddingIndex.upsert({
            projectId: document.projectId,
            contentHash: this.contentHash(document.content, modelId),
            modelId,
            embedding,
          });
        }),
      );
    }
    await this.embeddingIndex.removeUnpublishedProjects();
  }

  private async loadRankedProjects(
    matches: Array<{ projectId: string; similarity: number }>,
    filters: ProjectSemanticSearchQuery['filters'],
  ): Promise<ProjectSemanticMatch[]> {
    if (matches.length === 0) return [];
    const projects = await this.repository.listPublishedProjectsByIds(
      matches.map(({ projectId }) => projectId),
      filters,
    );
    const projectById = new Map(
      projects.map((project) => [project.id, project]),
    );
    return matches.flatMap((match) => {
      const project = projectById.get(match.projectId);
      return project ? [{ project, similarity: match.similarity }] : [];
    });
  }

  private contentHash(content: string, modelId: string): string {
    return createHash('sha256')
      .update(`${modelId}\0${content}`)
      .digest('hex');
  }
}
