export type NotificationType =
  | 'PROJECT_INVITATION'
  | 'PROJECT_REVIEW_DECISION'
  | 'DIRECTOR_PROFILE_DECISION'
  | 'PROJECT_MODERATION'

export interface Notification {
  id: string
  type: NotificationType
  title: string
  message: string
  entityType: string | null
  entityId: string | null
  readAt: string | null
  createdAt: string
}

export interface NotificationList {
  items: Notification[]
  unreadCount: number
}
