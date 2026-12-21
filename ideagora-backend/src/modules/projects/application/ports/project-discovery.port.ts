import type {
  ProjectSummary,
} from '../../domain/project-repository.js';

export type ProjectEmbedding = readonly number[];
export type ProjectEmbeddingTask = 'search_document' | 'search_query';

export interface ProjectDiscoveryFilters {
  universityId?: string;
  campusId?: string;
  facultyId?: string;
  careerId?: string;
  keyword?: string;
}

export interface ProjectEmbeddingDocument {
  projectId: string;
  content: string;
}

export interface ProjectRecommendationProfile {
  content: string | null;
  excludedProjectIds: string[];
}

export interface ProjectDiscoveryRepositoryPort {
  listPublishedProjectDocuments(): Promise<ProjectEmbeddingDocument[]>;
  listPublishedProjectsByIds(
    projectIds: string[],
    filters?: ProjectDiscoveryFilters,
  ): Promise<ProjectSummary[]>;
  getRecommendationProfile(
    userId: string,
  ): Promise<ProjectRecommendationProfile>;
}

export interface ProjectEmbeddingProviderPort {
  readonly modelId: string;
  embed(
    text: string,
    task: ProjectEmbeddingTask,
  ): Promise<ProjectEmbedding>;
  embedMany(
    texts: string[],
    task: ProjectEmbeddingTask,
  ): Promise<ProjectEmbedding[]>;
}

export interface ProjectEmbeddingIndexPort {
  getContentHashes(
    projectIds: string[],
  ): Promise<Map<string, { contentHash: string; modelId: string }>>;
  upsert(input: {
    projectId: string;
    contentHash: string;
    modelId: string;
    embedding: ProjectEmbedding;
  }): Promise<void>;
  remove(projectId: string): Promise<void>;
  removeUnpublishedProjects(): Promise<void>;
  search(input: {
    embedding: ProjectEmbedding;
    limit: number;
    filters?: ProjectDiscoveryFilters;
    excludeProjectIds?: string[];
  }): Promise<Array<{ projectId: string; similarity: number }>>;
}

export interface ProjectSemanticSearchQuery {
  text: string;
  limit: number;
  filters?: ProjectDiscoveryFilters;
}

export interface ProjectSemanticMatch {
  project: ProjectSummary;
  similarity: number;
}

export interface ProjectSemanticSearchPort {
  search(query: ProjectSemanticSearchQuery): Promise<ProjectSemanticMatch[]>;
}

export interface ProjectRecommendationQuery {
  userId: string;
  limit: number;
  excludeProjectIds?: string[];
}

export interface ProjectRecommendationResult {
  items: ProjectSemanticMatch[];
  profileReady: boolean;
}

export interface ProjectRecommendationPort {
  recommend(
    query: ProjectRecommendationQuery,
  ): Promise<ProjectRecommendationResult>;
}

export const PROJECT_DISCOVERY_REPOSITORY = Symbol(
  'PROJECT_DISCOVERY_REPOSITORY',
);
export const PROJECT_SEMANTIC_SEARCH = Symbol('PROJECT_SEMANTIC_SEARCH');
export const PROJECT_RECOMMENDATIONS = Symbol('PROJECT_RECOMMENDATIONS');
export const PROJECT_EMBEDDING_PROVIDER = Symbol('PROJECT_EMBEDDING_PROVIDER');
export const PROJECT_EMBEDDING_INDEX = Symbol('PROJECT_EMBEDDING_INDEX');
export const PROJECT_EMBEDDING_DIMENSIONS = 768;
