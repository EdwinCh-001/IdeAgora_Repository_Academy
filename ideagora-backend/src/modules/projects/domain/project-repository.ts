import type { UserRole } from '../../../common/domain/user-role.js';

export type ProjectStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'PUBLISHED'
  | 'HIDDEN';

export type ProjectMemberRole = 'OWNER' | 'COLLABORATOR';

export type ProjectInvitationRole = 'COLLABORATOR' | 'DIRECTOR';

export type ProjectInvitationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export type ProjectInvitationDecision = 'ACCEPT' | 'REJECT';

export type ProjectReviewDecision =
  'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';

export type ProjectFeedbackCategory =
  'DOCUMENTATION' | 'CONTENT' | 'METHODOLOGY' | 'RESULTS' | 'TECHNICAL';

export type ProjectPublicationAction = 'PUBLISH' | 'HIDE';

export type ProjectCatalogSort = 'recent' | 'oldest' | 'title';

export interface ProjectCatalogFilters {
  q: string | null;
  universityId: string | null;
  campusId: string | null;
  facultyId: string | null;
  careerId: string | null;
  keyword: string | null;
  page: number;
  pageSize: number;
  sort: ProjectCatalogSort;
}

export interface ProjectCatalogPage {
  items: ProjectSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ProjectCatalogFiltersOptions {
  universities: Array<{ id: string; name: string }>;
  faculties: Array<{ id: string; name: string; universityId: string }>;
  careers: Array<{ id: string; name: string; facultyId: string }>;
}

export interface ProjectInteraction {
  projectId: string;
  liked: boolean;
  favorited: boolean;
  likeCount: number;
  favoriteCount: number;
}

export interface ProjectActor {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  ipAddress: string | null;
}

export interface ProjectPerson {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface ProjectAcademicScope {
  universityId: string;
  campusId: string | null;
  facultyId: string | null;
  careerId: string | null;
}

export interface ProjectAcademicScopeNames {
  universityName: string;
  campusName: string | null;
  facultyName: string | null;
  careerName: string | null;
}

export type ProjectAcademicScopeResult =
  | {
      ok: true;
      scope: ProjectAcademicScope;
      names: ProjectAcademicScopeNames;
    }
  | {
      ok: false;
      reason: 'NO_ACADEMIC_SCOPE' | 'INVALID_FACULTY' | 'INVALID_CAREER';
    };

export type ProjectFailureReason =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'INVALID_STATE'
  | 'TITLE_CONFLICT'
  | 'MEMBER_LIMIT'
  | 'ALREADY_INVITED'
  | 'INVALID_INVITEE'
  | 'DIRECTOR_ALREADY_ASSIGNED'
  | 'DIRECTOR_REQUIRED'
  | 'FILES_REQUIRED'
  | 'FILE_LIMIT'
  | 'FILE_VERSION_CONFLICT'
  | 'INVITATION_NOT_FOUND'
  | 'INVITATION_NOT_PENDING'
  | 'NO_ACADEMIC_SCOPE'
  | 'INVALID_FACULTY'
  | 'INVALID_CAREER';

export type ProjectResult<T> =
  { ok: true; value: T } | { ok: false; reason: ProjectFailureReason };

export interface ProjectMember {
  id: string;
  userId: string;
  role: ProjectMemberRole;
  joinedAt: Date;
  user: ProjectPerson;
}

export interface ProjectFileRecord {
  id: string;
  groupId: string;
  projectId: string;
  fileName: string;
  description: string | null;
  mimeType: string;
  sizeBytes: number;
  version: number;
  isCurrent: boolean;
  uploadedAt: Date;
  uploadedBy: ProjectPerson;
}

export interface StoredProjectFile {
  id: string;
  fileName: string;
  mimeType: string;
  storagePath: string;
}

export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  keywords: string[];
  status: ProjectStatus;
  owner: ProjectPerson;
  directorId: string | null;
  director: ProjectPerson | null;
  memberCount: number;
  fileCount: number;
  likeCount: number;
  favoriteCount: number;
  viewCount: number;
  downloadCount: number;
  universityId: string;
  universityName: string;
  universityAcronym: string | null;
  campusName: string | null;
  facultyId: string | null;
  facultyName: string | null;
  careerId: string | null;
  careerName: string | null;
  createdAt: Date;
  updatedAt: Date;
  submittedAt: Date | null;
  approvedAt: Date | null;
  publishedAt: Date | null;
}

export interface ProjectDetail extends ProjectSummary {
  director: ProjectPerson | null;
  members: ProjectMember[];
  files: ProjectFileRecord[];
  feedbackCount: number;
  reviewCount: number;
}

export interface PublicProjectDetail extends ProjectSummary {
  director: ProjectPerson | null;
  members: ProjectMember[];
  files: ProjectFileRecord[];
}

export interface ProjectInvitation {
  id: string;
  projectId: string;
  projectTitle: string;
  role: ProjectInvitationRole;
  status: ProjectInvitationStatus;
  createdAt: Date;
  respondedAt: Date | null;
  invitedBy: ProjectPerson;
  invitedUser: ProjectPerson;
}

export interface ProjectFeedback {
  id: string;
  category: ProjectFeedbackCategory;
  body: string;
  createdAt: Date;
  author: ProjectPerson;
}

export interface ProjectReview {
  id: string;
  decision: ProjectReviewDecision;
  comments: string;
  createdAt: Date;
  reviewer: ProjectPerson;
}

export interface ProjectActivityEvent {
  id: string;
  action: string;
  actorId: string | null;
  actorName: string;
  createdAt: Date;
}

export interface CreateProjectInput {
  actor: ProjectActor;
  scope: ProjectAcademicScope;
  title: string;
  description: string;
  keywords: string[];
  now: Date;
}

export interface UpdateProjectInput {
  actor: ProjectActor;
  projectId: string;
  scope: ProjectAcademicScope;
  title: string;
  description: string;
  keywords: string[];
  now: Date;
}

export interface SavedProjectFile {
  storagePath: string;
  fileName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
}

export interface ProjectRepository {
  resolveAcademicScope(
    actorId: string,
    facultyId: string | null,
    careerId: string | null,
  ): Promise<ProjectAcademicScopeResult>;
  createProject(
    input: CreateProjectInput,
  ): Promise<ProjectResult<ProjectDetail>>;
  listProjectsForUser(userId: string): Promise<ProjectSummary[]>;
  findProjectForActor(
    actorId: string,
    projectId: string,
  ): Promise<ProjectDetail | null>;
  findProjectForPublic(projectId: string): Promise<PublicProjectDetail | null>;
  listPublicProjects(
    filters: ProjectCatalogFilters,
  ): Promise<ProjectCatalogPage>;
  listPublicProjectFilters(): Promise<ProjectCatalogFiltersOptions>;
  findProjectInteraction(
    userId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectInteraction>>;
  setProjectLike(input: {
    actor: ProjectActor;
    projectId: string;
    liked: boolean;
    now: Date;
  }): Promise<ProjectResult<ProjectInteraction>>;
  setProjectFavorite(input: {
    actor: ProjectActor;
    projectId: string;
    favorited: boolean;
    now: Date;
  }): Promise<ProjectResult<ProjectInteraction>>;
  listFavoriteProjects(userId: string): Promise<ProjectSummary[]>;
  listLikedProjects(userId: string): Promise<ProjectSummary[]>;
  updateProject(
    input: UpdateProjectInput,
  ): Promise<ProjectResult<ProjectSummary>>;
  deleteProject(input: {
    actor: ProjectActor;
    projectId: string;
  }): Promise<ProjectResult<{ storagePaths: string[] }>>;
  submitProject(input: {
    actor: ProjectActor;
    projectId: string;
    now: Date;
  }): Promise<ProjectResult<ProjectSummary>>;
  changePublication(input: {
    actor: ProjectActor;
    projectId: string;
    action: ProjectPublicationAction;
    now: Date;
  }): Promise<ProjectResult<ProjectSummary>>;
  inviteParticipant(input: {
    actor: ProjectActor;
    projectId: string;
    email: string;
    role: ProjectInvitationRole;
    now: Date;
  }): Promise<ProjectResult<ProjectInvitation>>;
  listProjectInvitations(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectInvitation[]>>;
  listInvitationsForUser(userId: string): Promise<ProjectInvitation[]>;
  cancelInvitation(input: {
    actor: ProjectActor;
    projectId: string;
    invitationId: string;
    now: Date;
  }): Promise<ProjectResult<null>>;
  respondToInvitation(input: {
    userId: string;
    invitationId: string;
    decision: ProjectInvitationDecision;
    now: Date;
  }): Promise<ProjectResult<ProjectInvitation>>;
  listMembers(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectMember[]>>;
  removeMember(input: {
    actor: ProjectActor;
    projectId: string;
    memberId: string;
    now: Date;
  }): Promise<ProjectResult<null>>;
  createFile(input: {
    actor: ProjectActor;
    projectId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>>;
  createFileVersion(input: {
    actor: ProjectActor;
    projectId: string;
    fileId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>>;
  deleteFile(input: {
    actor: ProjectActor;
    projectId: string;
    fileId: string;
    now: Date;
  }): Promise<ProjectResult<{ storagePaths: string[] }>>;
  listFiles(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>>;
  listFileVersions(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>>;
  findFileForDownload(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null>;
  findPublicFileForDownload(
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null>;
  registerProjectView(projectId: string): Promise<void>;
  registerProjectDownload(projectId: string): Promise<void>;
  addFeedback(input: {
    actor: ProjectActor;
    projectId: string;
    category: ProjectFeedbackCategory;
    body: string;
    now: Date;
  }): Promise<ProjectResult<ProjectFeedback>>;
  listFeedback(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFeedback[]>>;
  addReview(input: {
    actor: ProjectActor;
    projectId: string;
    decision: ProjectReviewDecision;
    comments: string;
    now: Date;
  }): Promise<ProjectResult<ProjectReview>>;
  listReviews(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectReview[]>>;
  listProjectActivity(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectActivityEvent[]>>;
}

export type ProjectCatalogRepository = Pick<
  ProjectRepository,
  | 'resolveAcademicScope'
  | 'createProject'
  | 'listProjectsForUser'
  | 'findProjectForActor'
  | 'findProjectForPublic'
  | 'listPublicProjects'
  | 'listPublicProjectFilters'
>;

export type ProjectLifecycleRepository = Pick<
  ProjectRepository,
  | 'resolveAcademicScope'
  | 'updateProject'
  | 'deleteProject'
  | 'submitProject'
  | 'changePublication'
>;

export type ProjectInteractionRepository = Pick<
  ProjectRepository,
  | 'findProjectInteraction'
  | 'setProjectLike'
  | 'setProjectFavorite'
  | 'listFavoriteProjects'
  | 'listLikedProjects'
  | 'registerProjectView'
  | 'registerProjectDownload'
>;

export type ProjectCollaborationRepository = Pick<
  ProjectRepository,
  | 'inviteParticipant'
  | 'listProjectInvitations'
  | 'listInvitationsForUser'
  | 'cancelInvitation'
  | 'respondToInvitation'
  | 'listMembers'
  | 'removeMember'
>;

export type ProjectFileRepository = Pick<
  ProjectRepository,
  | 'createFile'
  | 'createFileVersion'
  | 'deleteFile'
  | 'listFiles'
  | 'listFileVersions'
  | 'findFileForDownload'
  | 'findPublicFileForDownload'
>;

export type ProjectFeedbackRepository = Pick<
  ProjectRepository,
  'addFeedback' | 'listFeedback'
>;

export type ProjectReviewRepository = Pick<
  ProjectRepository,
  'addReview' | 'listReviews'
>;

export type ProjectActivityRepository = Pick<
  ProjectRepository,
  'listProjectActivity'
>;

export const PROJECT_REPOSITORY = Symbol('PROJECT_REPOSITORY');
export const PROJECT_CATALOG_REPOSITORY = Symbol('PROJECT_CATALOG_REPOSITORY');
export const PROJECT_LIFECYCLE_REPOSITORY = Symbol(
  'PROJECT_LIFECYCLE_REPOSITORY',
);
export const PROJECT_INTERACTION_REPOSITORY = Symbol(
  'PROJECT_INTERACTION_REPOSITORY',
);
export const PROJECT_COLLABORATION_REPOSITORY = Symbol(
  'PROJECT_COLLABORATION_REPOSITORY',
);
export const PROJECT_FILE_REPOSITORY = Symbol('PROJECT_FILE_REPOSITORY');
export const PROJECT_FEEDBACK_REPOSITORY = Symbol(
  'PROJECT_FEEDBACK_REPOSITORY',
);
export const PROJECT_REVIEW_REPOSITORY = Symbol('PROJECT_REVIEW_REPOSITORY');
export const PROJECT_ACTIVITY_REPOSITORY = Symbol(
  'PROJECT_ACTIVITY_REPOSITORY',
);
export const PROJECT_MEMBER_LIMIT = 5;
export const PROJECT_FILE_LIMIT = 5;
