import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { ListNotificationsUseCase } from '../application/list-notifications.use-case.js';
import { MarkAllNotificationsReadUseCase } from '../application/mark-all-notifications-read.use-case.js';
import { MarkNotificationReadUseCase } from '../application/mark-notification-read.use-case.js';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationController {
  constructor(
    private readonly listNotifications: ListNotificationsUseCase,
    private readonly markNotificationRead: MarkNotificationReadUseCase,
    private readonly markAllNotificationsRead: MarkAllNotificationsReadUseCase,
  ) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) {
    return this.listNotifications.execute(this.userId(request));
  }

  @Patch('read-all')
  markAll(@Req() request: AuthenticatedRequest) {
    return this.markAllNotificationsRead.execute(this.userId(request));
  }

  @Patch(':id/read')
  markRead(
    @Param('id', new ParseUUIDPipe()) notificationId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.markNotificationRead.execute(
      this.userId(request),
      notificationId,
    );
  }

  private userId(request: AuthenticatedRequest): string {
    if (!request.user) {
      throw new UnauthorizedException('Inicia sesión para continuar.');
    }
    return request.user.id;
  }
}
