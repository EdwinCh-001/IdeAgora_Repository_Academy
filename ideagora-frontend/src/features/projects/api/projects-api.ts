import { apiClient } from '../../../shared/api/api-client'
import type {
  ProjectCatalogFiltersOptions,
  ProjectCatalogPage,
  ProjectCatalogQuery,
  ProjectActivityEvent,
  ProjectDataPayload,
  ProjectDetail,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectFile,
  ProjectInteraction,
  ProjectInvitation,
  ProjectMember,
  ProjectReview,
  ProjectRecommendationResponse,
  ProjectSemanticMatch,
  ProjectSemanticQuery,
  ProjectSummary,
  PublicProjectDetail,
} from '../types/project-types'

export const projectsApi = {
  async listMine(): Promise<ProjectSummary[]> {
    const response = await apiClient.get<ProjectSummary[]>('/projects')
    return response.data
  },

  async getMine(projectId: string): Promise<ProjectDetail> {
    const response = await apiClient.get<ProjectDetail>(
      `/projects/${projectId}`,
    )
    return response.data
  },

  async listActivity(projectId: string): Promise<ProjectActivityEvent[]> {
    const response = await apiClient.get<ProjectActivityEvent[]>(
      `/projects/${projectId}/activity`,
    )
    return response.data
  },

  async create(payload: ProjectDataPayload): Promise<ProjectDetail> {
    const response = await apiClient.post<ProjectDetail>('/projects', payload)
    return response.data
  },

  async update(
    projectId: string,
    payload: ProjectDataPayload,
  ): Promise<ProjectSummary> {
    const response = await apiClient.put<ProjectSummary>(
      `/projects/${projectId}`,
      payload,
    )
    return response.data
  },

  async remove(projectId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}`)
  },

  async submit(projectId: string): Promise<ProjectSummary> {
    const response = await apiClient.post<ProjectSummary>(
      `/projects/${projectId}/submit`,
    )
    return response.data
  },

  async publish(projectId: string): Promise<ProjectSummary> {
    const response = await apiClient.post<ProjectSummary>(
      `/projects/${projectId}/publish`,
    )
    return response.data
  },

  async hide(projectId: string): Promise<ProjectSummary> {
    const response = await apiClient.post<ProjectSummary>(
      `/projects/${projectId}/hide`,
    )
    return response.data
  },

  async listMembers(projectId: string): Promise<ProjectMember[]> {
    const response = await apiClient.get<ProjectMember[]>(
      `/projects/${projectId}/members`,
    )
    return response.data
  },

  async removeMember(projectId: string, memberId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/members/${memberId}`)
  },

  async listProjectInvitations(
    projectId: string,
  ): Promise<ProjectInvitation[]> {
    const response = await apiClient.get<ProjectInvitation[]>(
      `/projects/${projectId}/invitations`,
    )
    return response.data
  },

  async invite(
    projectId: string,
    email: string,
    role: 'COLLABORATOR' | 'DIRECTOR',
  ): Promise<ProjectInvitation> {
    const response = await apiClient.post<ProjectInvitation>(
      `/projects/${projectId}/invitations`,
      { email, role },
    )
    return response.data
  },

  async cancelInvitation(
    projectId: string,
    invitationId: string,
  ): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/invitations/${invitationId}`)
  },

  async uploadFile(
    projectId: string,
    file: File,
    description: string,
  ): Promise<ProjectFile> {
    const payload = new FormData()
    payload.append('file', file)
    if (description.trim()) payload.append('description', description.trim())
    const response = await apiClient.post<ProjectFile>(
      `/projects/${projectId}/files`,
      payload,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data
  },

  async uploadFileVersion(
    projectId: string,
    fileId: string,
    file: File,
    description: string,
  ): Promise<ProjectFile> {
    const payload = new FormData()
    payload.append('file', file)
    if (description.trim()) payload.append('description', description.trim())
    const response = await apiClient.post<ProjectFile>(
      `/projects/${projectId}/files/${fileId}/versions`,
      payload,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    return response.data
  },

  async removeFile(projectId: string, fileId: string): Promise<void> {
    await apiClient.delete(`/projects/${projectId}/files/${fileId}`)
  },

  async downloadPrivateFile(projectId: string, fileId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/projects/${projectId}/files/${fileId}/download`,
      { responseType: 'blob' },
    )
    return response.data
  },

  async listFileVersions(
    projectId: string,
    fileId: string,
  ): Promise<ProjectFile[]> {
    const response = await apiClient.get<ProjectFile[]>(
      `/projects/${projectId}/files/${fileId}/versions`,
    )
    return response.data
  },

  async listFeedback(projectId: string): Promise<ProjectFeedback[]> {
    const response = await apiClient.get<ProjectFeedback[]>(
      `/projects/${projectId}/feedback`,
    )
    return response.data
  },

  async addFeedback(
    projectId: string,
    category: ProjectFeedbackCategory,
    body: string,
  ): Promise<ProjectFeedback> {
    const response = await apiClient.post<ProjectFeedback>(
      `/projects/${projectId}/feedback`,
      { category, body },
    )
    return response.data
  },

  async listReviews(projectId: string): Promise<ProjectReview[]> {
    const response = await apiClient.get<ProjectReview[]>(
      `/projects/${projectId}/reviews`,
    )
    return response.data
  },

  async submitReview(
    projectId: string,
    decision: ProjectReview['decision'],
    comments: string,
  ): Promise<ProjectReview> {
    const response = await apiClient.post<ProjectReview>(
      `/projects/${projectId}/reviews`,
      { decision, comments },
    )
    return response.data
  },

  async listPublic(
    query: ProjectCatalogQuery,
    signal?: AbortSignal,
  ): Promise<ProjectCatalogPage> {
    const params = {
      ...query,
      q: query.q.trim() || undefined,
    }
    const response = await apiClient.get<ProjectCatalogPage>(
      '/public/projects',
      { params, signal },
    )
    return response.data
  },

  async searchSemantic(
    query: ProjectSemanticQuery,
    signal?: AbortSignal,
  ): Promise<ProjectSemanticMatch[]> {
    const response = await apiClient.get<{ items: ProjectSemanticMatch[] }>(
      '/public/projects/semantic-search',
      { params: query, signal },
    )
    return response.data.items
  },

  async getRecommendations(
    signal?: AbortSignal,
  ): Promise<ProjectRecommendationResponse> {
    const response = await apiClient.get<ProjectRecommendationResponse>(
      '/projects/recommendations',
      { signal },
    )
    return response.data
  },

  async getPublicFilters(
    signal?: AbortSignal,
  ): Promise<ProjectCatalogFiltersOptions> {
    const response = await apiClient.get<ProjectCatalogFiltersOptions>(
      '/public/projects/filters',
      { signal },
    )
    return response.data
  },

  async getPublic(projectId: string): Promise<PublicProjectDetail> {
    const response = await apiClient.get<PublicProjectDetail>(
      `/public/projects/${projectId}`,
    )
    return response.data
  },

  async getInteraction(projectId: string): Promise<ProjectInteraction> {
    const response = await apiClient.get<ProjectInteraction>(
      `/projects/${projectId}/interaction`,
    )
    return response.data
  },

  async setLike(
    projectId: string,
    liked: boolean,
  ): Promise<ProjectInteraction> {
    const response = liked
      ? await apiClient.post<ProjectInteraction>(`/projects/${projectId}/like`)
      : await apiClient.delete<ProjectInteraction>(
          `/projects/${projectId}/like`,
        )
    return response.data
  },

  async setFavorite(
    projectId: string,
    favorited: boolean,
  ): Promise<ProjectInteraction> {
    const response = favorited
      ? await apiClient.post<ProjectInteraction>(
          `/projects/${projectId}/favorite`,
        )
      : await apiClient.delete<ProjectInteraction>(
          `/projects/${projectId}/favorite`,
        )
    return response.data
  },

  async listFavorites(): Promise<ProjectSummary[]> {
    const response = await apiClient.get<ProjectSummary[]>(
      '/projects/me/favorites',
    )
    return response.data
  },

  async listLikes(): Promise<ProjectSummary[]> {
    const response = await apiClient.get<ProjectSummary[]>('/projects/me/likes')
    return response.data
  },

  async listInvitations(): Promise<ProjectInvitation[]> {
    const response = await apiClient.get<ProjectInvitation[]>('/invitations')
    return response.data
  },

  async respondToInvitation(
    invitationId: string,
    decision: 'ACCEPT' | 'REJECT',
  ): Promise<ProjectInvitation> {
    const response = await apiClient.post<ProjectInvitation>(
      `/invitations/${invitationId}/respond`,
      { decision },
    )
    return response.data
  },

  async downloadPublicFile(projectId: string, fileId: string): Promise<Blob> {
    const response = await apiClient.get<Blob>(
      `/public/projects/${projectId}/files/${fileId}/download`,
      { responseType: 'blob' },
    )
    return response.data
  },
}
