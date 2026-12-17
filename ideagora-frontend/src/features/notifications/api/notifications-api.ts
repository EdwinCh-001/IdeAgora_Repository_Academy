import { apiClient } from '../../../shared/api/api-client'
import type {
  Notification,
  NotificationList,
} from '../types/notification-types'

export const notificationsApi = {
  async list(): Promise<NotificationList> {
    const response = await apiClient.get<NotificationList>('/notifications')
    return response.data
  },

  async markRead(notificationId: string): Promise<Notification> {
    const response = await apiClient.patch<Notification>(
      `/notifications/${notificationId}/read`,
    )
    return response.data
  },

  async markAllRead(): Promise<{ updated: number }> {
    const response = await apiClient.patch<{ updated: number }>(
      '/notifications/read-all',
    )
    return response.data
  },
}
