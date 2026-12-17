import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  NotificationList,
  NotificationRecord,
  NotificationRepository,
  NotificationType,
} from '../domain/notification-repository.js';

const notificationSelect = {
  id: true,
  type: true,
  title: true,
  message: true,
  entity_type: true,
  entity_id: true,
  read_at: true,
  created_at: true,
} as const;

type NotificationRow = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  entity_type: string | null;
  entity_id: string | null;
  read_at: Date | null;
  created_at: Date;
};

@Injectable()
export class PrismaNotificationRepository implements NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string): Promise<NotificationList> {
    const [items, unreadCount] = await this.prisma.$transaction([
      this.prisma.notifications.findMany({
        where: { user_id: userId },
        select: notificationSelect,
        orderBy: { created_at: 'desc' },
        take: 50,
      }),
      this.prisma.notifications.count({
        where: { user_id: userId, read_at: null },
      }),
    ]);

    return {
      items: items.map((item) => this.map(item)),
      unreadCount,
    };
  }

  async markRead(
    userId: string,
    notificationId: string,
    readAt: Date,
  ): Promise<NotificationRecord | null> {
    const existing = await this.prisma.notifications.findFirst({
      where: { id: notificationId, user_id: userId },
      select: notificationSelect,
    });
    if (!existing) {
      return null;
    }
    if (existing.read_at) {
      return this.map(existing);
    }

    const updated = await this.prisma.notifications.update({
      where: { id: existing.id },
      data: { read_at: readAt },
      select: notificationSelect,
    });
    return this.map(updated);
  }

  async markAllRead(userId: string, readAt: Date): Promise<number> {
    const result = await this.prisma.notifications.updateMany({
      where: { user_id: userId, read_at: null },
      data: { read_at: readAt },
    });
    return result.count;
  }

  private map(row: NotificationRow): NotificationRecord {
    return {
      id: row.id,
      type: row.type,
      title: row.title,
      message: row.message,
      entityType: row.entity_type,
      entityId: row.entity_id,
      readAt: row.read_at,
      createdAt: row.created_at,
    };
  }
}
