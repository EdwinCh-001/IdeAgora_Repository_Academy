import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { GetAnalyticsOverviewUseCase } from './application/get-analytics-overview.use-case.js';
import { ANALYTICS_REPOSITORY } from './domain/analytics-repository.js';
import { PrismaAnalyticsRepository } from './infrastructure/prisma-analytics.repository.js';
import { AnalyticsController } from './presentation/analytics.controller.js';

@Module({
  imports: [AuthenticationModule, PrismaModule],
  controllers: [AnalyticsController],
  providers: [
    GetAnalyticsOverviewUseCase,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: ANALYTICS_REPOSITORY,
      useClass: PrismaAnalyticsRepository,
    },
  ],
})
export class AnalyticsModule {}
