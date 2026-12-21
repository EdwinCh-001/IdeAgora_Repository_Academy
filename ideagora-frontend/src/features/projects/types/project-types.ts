export type ProjectCatalogSort = 'recent' | 'oldest' | 'title'

export interface ProjectSummary {
  id: string
  title: string
  description: string
  keywords: string[]
  status: string
  owner: ProjectPerson
  directorId: string | null
  director: ProjectPerson | null
  memberCount: number
  fileCount: number
  likeCount: number
  favoriteCount: number
  viewCount: number
  universityId: string
  universityName: string
  universityAcronym: string | null
  campusName: string | null
  facultyId: string | null
  facultyName: string | null
  careerId: string | null
  careerName: string | null
  createdAt: string
  updatedAt: string
  submittedAt: string | null
  approvedAt: string | null
  publishedAt: string | null
}

export interface ProjectPerson {
  id: string
  firstName: string
  lastName: string
  email: string
}

export interface ProjectFile {
  id: string
  groupId: string
  projectId: string
  fileName: string
  description: string | null
  mimeType: string
  sizeBytes: number
  version: number
  isCurrent: boolean
  uploadedAt: string
  uploadedBy: ProjectPerson
}

export interface ProjectMember {
  id: string
  userId: string
  role: 'OWNER' | 'COLLABORATOR'
  joinedAt: string
  user: ProjectPerson
}

export type ProjectFeedbackCategory =
  'DOCUMENTATION' | 'CONTENT' | 'METHODOLOGY' | 'RESULTS' | 'TECHNICAL'

export interface ProjectFeedback {
  id: string
  category: ProjectFeedbackCategory
  body: string
  createdAt: string
  author: ProjectPerson
}

export interface ProjectReview {
  id: string
  decision: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED'
  comments: string
  createdAt: string
  reviewer: ProjectPerson
}

export interface ProjectActivityEvent {
  id: string
  action: string
  actorId: string | null
  actorName: string
  createdAt: string
}

export interface PublicProjectDetail extends ProjectSummary {
  director: ProjectPerson | null
  members: ProjectMember[]
  files: ProjectFile[]
}

export interface ProjectDetail extends ProjectSummary {
  director: ProjectPerson | null
  members: ProjectMember[]
  files: ProjectFile[]
  feedbackCount: number
  reviewCount: number
}

export interface ProjectDataPayload {
  title: string
  description: string
  keywords: string[]
  facultyId?: string
  careerId?: string
}

export interface ProjectCatalogPage {
  items: ProjectSummary[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface ProjectCatalogFiltersOptions {
  universities: Array<{ id: string; name: string }>
  faculties: Array<{ id: string; name: string; universityId: string }>
  careers: Array<{ id: string; name: string; facultyId: string }>
}

export interface ProjectCatalogQuery {
  q: string
  universityId?: string
  facultyId?: string
  careerId?: string
  page: number
  pageSize: number
  sort: ProjectCatalogSort
}

export interface ProjectSemanticQuery {
  q: string
  universityId?: string
  campusId?: string
  facultyId?: string
  careerId?: string
  keyword?: string
  limit: number
}

export interface ProjectSemanticMatch {
  project: ProjectSummary
  similarity: number
}

export interface ProjectRecommendationResponse {
  items: ProjectSemanticMatch[]
  profileReady: boolean
}

export interface ProjectInteraction {
  projectId: string
  liked: boolean
  favorited: boolean
  likeCount: number
  favoriteCount: number
}

export interface ProjectInvitation {
  id: string
  projectId: string
  projectTitle: string
  role: 'COLLABORATOR' | 'DIRECTOR'
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  createdAt: string
  respondedAt: string | null
  invitedBy: ProjectPerson
  invitedUser: ProjectPerson
}
