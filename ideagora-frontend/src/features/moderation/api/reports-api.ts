import { apiClient } from '../../../shared/api/api-client'
import type {
  ProjectReport,
  ProjectReportAction,
  ProjectReportList,
  ProjectReportReason,
  ReportProjectResponse,
} from '../types/report-types'

export const reportsApi = {
  async report(
    projectId: string,
    reason: ProjectReportReason,
    details: string,
  ): Promise<ReportProjectResponse> {
    const response = await apiClient.post<ReportProjectResponse>(
      `/public/projects/${projectId}/reports`,
      { reason, details: details.trim() || undefined },
    )
    return response.data
  },

  async list(): Promise<ProjectReportList> {
    const response =
      await apiClient.get<ProjectReportList>('/administration/reports')
    return response.data
  },

  async moderate(
    reportId: string,
    action: ProjectReportAction,
    resolution?: string,
  ): Promise<ProjectReport> {
    const payload = {
      action,
      ...(resolution?.trim() ? { resolution: resolution.trim() } : {}),
    }
    const response = await apiClient.patch<ProjectReport>(
      `/administration/reports/${reportId}`,
      payload,
    )
    return response.data
  },
}
