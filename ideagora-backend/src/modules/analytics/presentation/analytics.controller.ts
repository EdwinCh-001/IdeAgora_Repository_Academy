import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { Roles } from '../../../common/auth/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { GetAnalyticsOverviewUseCase } from '../application/get-analytics-overview.use-case.js';

@Controller('administration/analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN_GLOBAL', 'ADMIN_LOCAL')
export class AnalyticsController {
  constructor(
    private readonly getAnalyticsOverview: GetAnalyticsOverviewUseCase,
  ) {}

  @Get()
  overview(@Req() request: AuthenticatedRequest) {
    if (!request.user) {
      throw new UnauthorizedException('Inicia sesión para continuar.');
    }
    return this.getAnalyticsOverview.execute(
      request.user.id,
      request.user.role,
    );
  }
}
