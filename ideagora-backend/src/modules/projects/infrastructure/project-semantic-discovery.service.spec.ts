import type {
  ProjectDiscoveryRepositoryPort,
  ProjectEmbeddingIndexPort,
  ProjectEmbeddingProviderPort,
} from '../application/ports/project-discovery.port.js';
import type { ProjectSummary } from '../domain/project-repository.js';
import { ProjectSemanticDiscoveryService } from './project-semantic-discovery.service.js';

const embedding = Array.from({ length: 768 }, () => 0.01);

function projectSummary(id: string): ProjectSummary {
  return {
    id,
    title: 'Energía renovable',
    description: 'Investigación sobre energía renovable.',
    keywords: ['energía'],
    status: 'PUBLISHED',
    owner: {
      id: 'owner-1',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@example.edu',
    },
    directorId: null,
    director: null,
    memberCount: 1,
    fileCount: 1,
    likeCount: 0,
    favoriteCount: 0,
    viewCount: 0,
    downloadCount: 0,
    universityId: 'university-1',
    universityName: 'Universidad',
    universityAcronym: null,
    campusName: null,
    facultyId: null,
    facultyName: null,
    careerId: null,
    careerName: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    submittedAt: null,
    approvedAt: null,
    publishedAt: new Date('2026-01-01T00:00:00.000Z'),
  };
}

describe('ProjectSemanticDiscoveryService', () => {
  it('indexes published content once and returns projects in semantic rank order', async () => {
    const repository: ProjectDiscoveryRepositoryPort = {
      listPublishedProjectDocuments: vi.fn().mockResolvedValue([
        { projectId: 'project-1', content: 'Solar research project' },
      ]),
      listPublishedProjectsByIds: vi
        .fn()
        .mockResolvedValue([projectSummary('project-1')]),
      getRecommendationProfile: vi.fn(),
    };
    const embeddingProvider: ProjectEmbeddingProviderPort = {
      modelId: 'embeddinggemma',
      embed: vi.fn().mockResolvedValue(embedding),
      embedMany: vi.fn().mockResolvedValue([embedding]),
    };
    const embeddingIndex: ProjectEmbeddingIndexPort = {
      getContentHashes: vi.fn().mockResolvedValue(new Map()),
      upsert: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn().mockResolvedValue(undefined),
      removeUnpublishedProjects: vi.fn().mockResolvedValue(undefined),
      search: vi
        .fn()
        .mockResolvedValue([{ projectId: 'project-1', similarity: 0.81 }]),
    };
    const service = new ProjectSemanticDiscoveryService(
      repository,
      embeddingProvider,
      embeddingIndex,
    );

    await expect(
      service.search({ text: 'solar energy', limit: 10 }),
    ).resolves.toEqual([
      { project: projectSummary('project-1'), similarity: 0.81 },
    ]);

    expect(embeddingProvider.embedMany).toHaveBeenCalledWith(
      ['Solar research project'],
      'search_document',
    );
    expect(embeddingIndex.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        projectId: 'project-1',
        modelId: 'embeddinggemma',
        embedding,
      }),
    );
    expect(embeddingIndex.removeUnpublishedProjects).toHaveBeenCalledOnce();
    expect(embeddingIndex.search).toHaveBeenCalledWith({
      embedding,
      limit: 10,
      filters: undefined,
    });
  });

  it('returns an explicit unready state when a user has no recommendation context', async () => {
    const repository: ProjectDiscoveryRepositoryPort = {
      listPublishedProjectDocuments: vi.fn(),
      listPublishedProjectsByIds: vi.fn(),
      getRecommendationProfile: vi.fn().mockResolvedValue({
        content: null,
        excludedProjectIds: [],
      }),
    };
    const embeddingProvider: ProjectEmbeddingProviderPort = {
      modelId: 'embeddinggemma',
      embed: vi.fn(),
      embedMany: vi.fn(),
    };
    const embeddingIndex: ProjectEmbeddingIndexPort = {
      getContentHashes: vi.fn(),
      upsert: vi.fn(),
      remove: vi.fn(),
      removeUnpublishedProjects: vi.fn(),
      search: vi.fn(),
    };
    const service = new ProjectSemanticDiscoveryService(
      repository,
      embeddingProvider,
      embeddingIndex,
    );

    await expect(
      service.recommend({ userId: 'user-1', limit: 8 }),
    ).resolves.toEqual({ items: [], profileReady: false });
    expect(embeddingProvider.embed).not.toHaveBeenCalled();
    expect(embeddingIndex.search).not.toHaveBeenCalled();
  });

  it('excludes projects already associated with the recommending user', async () => {
    const repository: ProjectDiscoveryRepositoryPort = {
      listPublishedProjectDocuments: vi.fn().mockResolvedValue([]),
      listPublishedProjectsByIds: vi
        .fn()
        .mockResolvedValue([projectSummary('project-2')]),
      getRecommendationProfile: vi.fn().mockResolvedValue({
        content: 'Intereses: energía',
        excludedProjectIds: ['project-1'],
      }),
    };
    const embeddingProvider: ProjectEmbeddingProviderPort = {
      modelId: 'embeddinggemma',
      embed: vi.fn().mockResolvedValue(embedding),
      embedMany: vi.fn(),
    };
    const embeddingIndex: ProjectEmbeddingIndexPort = {
      getContentHashes: vi.fn().mockResolvedValue(new Map()),
      upsert: vi.fn(),
      remove: vi.fn(),
      removeUnpublishedProjects: vi.fn().mockResolvedValue(undefined),
      search: vi
        .fn()
        .mockResolvedValue([{ projectId: 'project-2', similarity: 0.77 }]),
    };
    const service = new ProjectSemanticDiscoveryService(
      repository,
      embeddingProvider,
      embeddingIndex,
    );

    await expect(
      service.recommend({ userId: 'user-1', limit: 8 }),
    ).resolves.toMatchObject({
      profileReady: true,
      items: [{ project: { id: 'project-2' }, similarity: 0.77 }],
    });
    expect(embeddingIndex.search).toHaveBeenCalledWith({
      embedding,
      limit: 40,
      excludeProjectIds: ['project-1'],
    });
  });
});
