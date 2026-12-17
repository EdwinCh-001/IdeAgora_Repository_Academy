import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ListNotificationsUseCase } from './list-notifications.use-case.js';
import { MarkAllNotificationsReadUseCase } from './mark-all-notifications-read.use-case.js';
import { MarkNotificationReadUseCase } from './mark-notification-read.use-case.js';
import type {
  NotificationRecord,
  NotificationRepository,
} from '../domain/notification-repository.js';

const notification: NotificationRecord = {
  id: 'notification-1',
  type: 'PROJECT_INVITATION',
  title: 'Nueva invitación',
  message: 'Te invitaron a colaborar.',
  entityType: 'PROJECT',
  entityId: 'project-1',
  readAt: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
};

function repositoryMock(
  overrides: Partial<NotificationRepository> = {},
): NotificationRepository {
  return {
    listForUser: vi.fn(),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
    ...overrides,
  };
}

describe('notification use cases', () => {
  it('lists only the requested user’s notifications via the repository', async () => {
    const listForUser = vi.fn().mockResolvedValue({
      items: [notification],
      unreadCount: 1,
    });
    const useCase = new ListNotificationsUseCase(
      repositoryMock({ listForUser }),
    );

    await expect(useCase.execute('user-1')).resolves.toEqual({
      items: [notification],
      unreadCount: 1,
    });
    expect(listForUser).toHaveBeenCalledWith('user-1');
  });

  it('returns not found when a notification is not owned by the user', async () => {
    const useCase = new MarkNotificationReadUseCase(
      repositoryMock({ markRead: vi.fn().mockResolvedValue(null) }),
    );

    await expect(
      useCase.execute('user-1', 'notification-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns the number of notifications marked as read', async () => {
    const markAllRead = vi.fn().mockResolvedValue(3);
    const useCase = new MarkAllNotificationsReadUseCase(
      repositoryMock({ markAllRead }),
    );

    await expect(useCase.execute('user-1')).resolves.toEqual({ updated: 3 });
    expect(markAllRead).toHaveBeenCalledWith(
      'user-1',
      expect.any(Date),
    );
  });
});
