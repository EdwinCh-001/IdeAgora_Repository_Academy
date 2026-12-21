import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { PROJECT_USE_CASE_PROVIDERS } from './application/project-use-case.providers.js';
import { PROJECT_INFRASTRUCTURE_PROVIDERS } from './infrastructure/project-infrastructure.providers.js';
import { ProjectController } from './presentation/project.controller.js';
import { ProjectFeedbackController } from './presentation/project-feedback.controller.js';
import { ProjectFileController } from './presentation/project-file.controller.js';
import { ProjectInteractionController } from './presentation/project-interaction.controller.js';
import { ProjectInvitationController } from './presentation/project-invitation.controller.js';
import { ProjectReviewController } from './presentation/project-review.controller.js';
import { PublicProjectController } from './presentation/public-project.controller.js';

@Module({
  imports: [AuthenticationModule, PrismaModule],
  controllers: [
    ProjectController,
    ProjectInvitationController,
    ProjectFileController,
    ProjectInteractionController,
    ProjectFeedbackController,
    ProjectReviewController,
    PublicProjectController,
  ],
  providers: [
    ...PROJECT_USE_CASE_PROVIDERS,
    ...PROJECT_INFRASTRUCTURE_PROVIDERS,
    JwtAuthGuard,
    RolesGuard,
  ],
})
export class ProjectsModule {}
