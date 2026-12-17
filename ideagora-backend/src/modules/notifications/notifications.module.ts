import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { ListNotificationsUseCase } from './application/list-notifications.use-case.js';
import { MarkAllNotificationsReadUseCase } from './application/mark-all-notifications-read.use-case.js';
import { MarkNotificationReadUseCase } from './application/mark-notification-read.use-case.js';
import { NOTIFICATION_REPOSITORY } from './domain/notification-repository.js';
import { PrismaNotificationRepository } from './infrastructure/prisma-notification.repository.js';
import { NotificationController } from './presentation/notification.controller.js';

@Module({
  imports: [AuthenticationModule, PrismaModule],
  controllers: [NotificationController],
  providers: [
    ListNotificationsUseCase,
    MarkNotificationReadUseCase,
    MarkAllNotificationsReadUseCase,
    JwtAuthGuard,
    {
      provide: NOTIFICATION_REPOSITORY,
      useClass: PrismaNotificationRepository,
    },
  ],
})
export class NotificationsModule {}
