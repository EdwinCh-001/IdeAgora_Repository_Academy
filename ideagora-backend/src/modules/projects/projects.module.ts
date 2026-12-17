import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { AddProjectFeedbackUseCase } from './application/add-project-feedback.use-case.js';
import { AddProjectFileVersionUseCase } from './application/add-project-file-version.use-case.js';
import { CancelInvitationUseCase } from './application/cancel-invitation.use-case.js';
import { ChangeProjectPublicationUseCase } from './application/change-project-publication.use-case.js';
import { CreateProjectUseCase } from './application/create-project.use-case.js';
import { DeleteProjectUseCase } from './application/delete-project.use-case.js';
import { DownloadProjectFileUseCase } from './application/download-project-file.use-case.js';
import { DownloadPublicProjectFileUseCase } from './application/download-public-project-file.use-case.js';
import { GetProjectInteractionUseCase } from './application/get-project-interaction.use-case.js';
import { GetProjectUseCase } from './application/get-project.use-case.js';
import { GetPublicProjectUseCase } from './application/get-public-project.use-case.js';
import { InviteParticipantUseCase } from './application/invite-participant.use-case.js';
import { ListFavoriteProjectsUseCase } from './application/list-favorite-projects.use-case.js';
import { ListLikedProjectsUseCase } from './application/list-liked-projects.use-case.js';
import { ListMyInvitationsUseCase } from './application/list-my-invitations.use-case.js';
import { ListMyProjectsUseCase } from './application/list-my-projects.use-case.js';
import { ListPublicProjectsUseCase } from './application/list-public-projects.use-case.js';
import { ListPublicProjectFiltersUseCase } from './application/list-public-project-filters.use-case.js';
import { ListProjectFeedbackUseCase } from './application/list-project-feedback.use-case.js';
import { ListProjectFileVersionsUseCase } from './application/list-project-file-versions.use-case.js';
import { ListProjectFilesUseCase } from './application/list-project-files.use-case.js';
import { ListProjectInvitationsUseCase } from './application/list-project-invitations.use-case.js';
import { ListProjectMembersUseCase } from './application/list-project-members.use-case.js';
import { ListProjectReviewsUseCase } from './application/list-project-reviews.use-case.js';
import { RemoveProjectMemberUseCase } from './application/remove-project-member.use-case.js';
import { RespondToInvitationUseCase } from './application/respond-to-invitation.use-case.js';
import { SetProjectFavoriteUseCase } from './application/set-project-favorite.use-case.js';
import { SetProjectLikeUseCase } from './application/set-project-like.use-case.js';
import { SubmitProjectReviewUseCase } from './application/submit-project-review.use-case.js';
import { SubmitProjectUseCase } from './application/submit-project.use-case.js';
import { UpdateProjectUseCase } from './application/update-project.use-case.js';
import { UploadProjectFileUseCase } from './application/upload-project-file.use-case.js';
import {
  PROJECT_REPOSITORY,
} from './domain/project-repository.js';
import { ProjectFileStorage } from './infrastructure/project-file.storage.js';
import { PrismaProjectRepository } from './infrastructure/prisma-project.repository.js';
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
    CreateProjectUseCase,
    ListMyProjectsUseCase,
    ListPublicProjectsUseCase,
    ListPublicProjectFiltersUseCase,
    GetProjectUseCase,
    GetProjectInteractionUseCase,
    SetProjectLikeUseCase,
    SetProjectFavoriteUseCase,
    ListFavoriteProjectsUseCase,
    ListLikedProjectsUseCase,
    UpdateProjectUseCase,
    DeleteProjectUseCase,
    SubmitProjectUseCase,
    ChangeProjectPublicationUseCase,
    InviteParticipantUseCase,
    ListProjectInvitationsUseCase,
    ListMyInvitationsUseCase,
    CancelInvitationUseCase,
    RespondToInvitationUseCase,
    ListProjectMembersUseCase,
    RemoveProjectMemberUseCase,
    UploadProjectFileUseCase,
    AddProjectFileVersionUseCase,
    ListProjectFilesUseCase,
    ListProjectFileVersionsUseCase,
    DownloadProjectFileUseCase,
    DownloadPublicProjectFileUseCase,
    AddProjectFeedbackUseCase,
    ListProjectFeedbackUseCase,
    SubmitProjectReviewUseCase,
    ListProjectReviewsUseCase,
    GetPublicProjectUseCase,
    ProjectFileStorage,
    JwtAuthGuard,
    RolesGuard,
    {
      provide: PROJECT_REPOSITORY,
      useClass: PrismaProjectRepository,
    },
  ],
})
export class ProjectsModule {}
