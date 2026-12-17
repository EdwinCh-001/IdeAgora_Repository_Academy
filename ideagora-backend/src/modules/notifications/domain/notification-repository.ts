export type NotificationType =
  | 'PROJECT_INVITATION'
  | 'PROJECT_REVIEW_DECISION'
  | 'DIRECTOR_PROFILE_DECISION'
  | 'PROJECT_MODERATION';

export interface NotificationRecord {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface NotificationList {
  items: NotificationRecord[];
  unreadCount: number;
}

export interface NotificationRepository {
  listForUser(userId: string): Promise<NotificationList>;
  markRead(
    userId: string,
    notificationId: string,
    readAt: Date,
  ): Promise<NotificationRecord | null>;
  markAllRead(userId: string, readAt: Date): Promise<number>;
}

export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');
