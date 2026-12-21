import {
  PROJECT_REPOSITORY,
  PROJECT_CATALOG_REPOSITORY,
  PROJECT_LIFECYCLE_REPOSITORY,
  PROJECT_INTERACTION_REPOSITORY,
  PROJECT_COLLABORATION_REPOSITORY,
  PROJECT_FILE_REPOSITORY,
  PROJECT_FEEDBACK_REPOSITORY,
  PROJECT_REVIEW_REPOSITORY,
  PROJECT_ACTIVITY_REPOSITORY,
} from '../domain/project-repository.js';
import { PROJECT_FILE_STORAGE } from '../application/ports/project-file-storage.port.js';
import {
  PROJECT_DISCOVERY_REPOSITORY,
  PROJECT_EMBEDDING_INDEX,
  PROJECT_EMBEDDING_PROVIDER,
  PROJECT_RECOMMENDATIONS,
  PROJECT_SEMANTIC_SEARCH,
} from '../application/ports/project-discovery.port.js';
import { PrismaProjectCatalogRepository } from './prisma-project-catalog.repository.js';
import { PrismaProjectActivityRepository } from './prisma-project-activity.repository.js';
import { PrismaProjectCollaborationRepository } from './prisma-project-collaboration.repository.js';
import { PrismaProjectDiscoveryRepository } from './prisma-project-discovery.repository.js';
import { PrismaProjectEmbeddingIndex } from './prisma-project-embedding.index.js';
import { PrismaProjectFeedbackRepository } from './prisma-project-feedback.repository.js';
import { PrismaProjectFileRepository } from './prisma-project-file.repository.js';
import { PrismaProjectInteractionRepository } from './prisma-project-interaction.repository.js';
import { PrismaProjectRepository } from './prisma-project.repository.js';
import { OllamaEmbeddingProvider } from './ollama-embedding.provider.js';
import { ProjectSemanticDiscoveryService } from './project-semantic-discovery.service.js';
import { ProjectFileStorage } from './project-file.storage.js';

export const PROJECT_INFRASTRUCTURE_PROVIDERS = [
  ProjectFileStorage,
  OllamaEmbeddingProvider,
  PrismaProjectEmbeddingIndex,
  PrismaProjectDiscoveryRepository,
  ProjectSemanticDiscoveryService,
  {
    provide: PROJECT_EMBEDDING_PROVIDER,
    useExisting: OllamaEmbeddingProvider,
  },
  {
    provide: PROJECT_EMBEDDING_INDEX,
    useExisting: PrismaProjectEmbeddingIndex,
  },
  {
    provide: PROJECT_DISCOVERY_REPOSITORY,
    useExisting: PrismaProjectDiscoveryRepository,
  },
  {
    provide: PROJECT_SEMANTIC_SEARCH,
    useExisting: ProjectSemanticDiscoveryService,
  },
  {
    provide: PROJECT_RECOMMENDATIONS,
    useExisting: ProjectSemanticDiscoveryService,
  },
  {
    provide: PROJECT_FILE_STORAGE,
    useExisting: ProjectFileStorage,
  },
  PrismaProjectCatalogRepository,
  PrismaProjectActivityRepository,
  PrismaProjectInteractionRepository,
  PrismaProjectCollaborationRepository,
  PrismaProjectFileRepository,
  PrismaProjectFeedbackRepository,
  PrismaProjectRepository,
  {
    provide: PROJECT_REPOSITORY,
    useExisting: PrismaProjectRepository,
  },
  {
    provide: PROJECT_CATALOG_REPOSITORY,
    useExisting: PrismaProjectCatalogRepository,
  },
  {
    provide: PROJECT_LIFECYCLE_REPOSITORY,
    useExisting: PrismaProjectCatalogRepository,
  },
  {
    provide: PROJECT_INTERACTION_REPOSITORY,
    useExisting: PrismaProjectInteractionRepository,
  },
  {
    provide: PROJECT_COLLABORATION_REPOSITORY,
    useExisting: PrismaProjectCollaborationRepository,
  },
  {
    provide: PROJECT_FILE_REPOSITORY,
    useExisting: PrismaProjectFileRepository,
  },
  {
    provide: PROJECT_FEEDBACK_REPOSITORY,
    useExisting: PrismaProjectFeedbackRepository,
  },
  {
    provide: PROJECT_REVIEW_REPOSITORY,
    useExisting: PrismaProjectFeedbackRepository,
  },
  {
    provide: PROJECT_ACTIVITY_REPOSITORY,
    useExisting: PrismaProjectActivityRepository,
  },
];
