import { apiClient } from '../../../shared/api/api-client'
import type { AnalyticsOverview } from '../types/analytics-types'

export const analyticsApi = {
  async getOverview(): Promise<AnalyticsOverview> {
    const response =
      await apiClient.get<AnalyticsOverview>('/administration/analytics')
    return response.data
  },
}
