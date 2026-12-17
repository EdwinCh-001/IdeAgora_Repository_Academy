import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationRepository,
} from '../domain/notification-repository.js';

@Injectable()
export class MarkNotificationReadUseCase {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY)
    private readonly repository: NotificationRepository,
  ) {}

  async execute(userId: string, notificationId: string) {
    const notification = await this.repository.markRead(
      userId,
      notificationId,
      new Date(),
    );
    if (!notification) {
      throw new NotFoundException('La notificación no existe.');
    }
    return notification;
  }
}
