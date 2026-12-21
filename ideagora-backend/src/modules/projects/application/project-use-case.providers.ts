import { AddProjectFeedbackUseCase } from './add-project-feedback.use-case.js';
import { AddProjectFileVersionUseCase } from './add-project-file-version.use-case.js';
import { CancelInvitationUseCase } from './cancel-invitation.use-case.js';
import { ChangeProjectPublicationUseCase } from './change-project-publication.use-case.js';
import { CreateProjectUseCase } from './create-project.use-case.js';
import { DeleteProjectUseCase } from './delete-project.use-case.js';
import { DeleteProjectFileUseCase } from './delete-project-file.use-case.js';
import { DownloadProjectFileUseCase } from './download-project-file.use-case.js';
import { DownloadPublicProjectFileUseCase } from './download-public-project-file.use-case.js';
import { GetProjectInteractionUseCase } from './get-project-interaction.use-case.js';
import { GetProjectUseCase } from './get-project.use-case.js';
import { GetPublicProjectUseCase } from './get-public-project.use-case.js';
import { InviteParticipantUseCase } from './invite-participant.use-case.js';
import { ListProjectActivityUseCase } from './list-project-activity.use-case.js';
import { ListRecommendedProjectsUseCase } from './list-recommended-projects.use-case.js';
import { ListFavoriteProjectsUseCase } from './list-favorite-projects.use-case.js';
import { ListLikedProjectsUseCase } from './list-liked-projects.use-case.js';
import { ListMyInvitationsUseCase } from './list-my-invitations.use-case.js';
import { ListMyProjectsUseCase } from './list-my-projects.use-case.js';
import { ListPublicProjectsUseCase } from './list-public-projects.use-case.js';
import { ListPublicProjectFiltersUseCase } from './list-public-project-filters.use-case.js';
import { ListProjectFeedbackUseCase } from './list-project-feedback.use-case.js';
import { ListProjectFileVersionsUseCase } from './list-project-file-versions.use-case.js';
import { ListProjectFilesUseCase } from './list-project-files.use-case.js';
import { ListProjectInvitationsUseCase } from './list-project-invitations.use-case.js';
import { ListProjectMembersUseCase } from './list-project-members.use-case.js';
import { ListProjectReviewsUseCase } from './list-project-reviews.use-case.js';
import { RemoveProjectMemberUseCase } from './remove-project-member.use-case.js';
import { RespondToInvitationUseCase } from './respond-to-invitation.use-case.js';
import { SetProjectFavoriteUseCase } from './set-project-favorite.use-case.js';
import { SetProjectLikeUseCase } from './set-project-like.use-case.js';
import { SubmitProjectReviewUseCase } from './submit-project-review.use-case.js';
import { SubmitProjectUseCase } from './submit-project.use-case.js';
import { SearchSemanticProjectsUseCase } from './search-semantic-projects.use-case.js';
import { UpdateProjectUseCase } from './update-project.use-case.js';
import { UploadProjectFileUseCase } from './upload-project-file.use-case.js';

const catalogUseCases = [
  CreateProjectUseCase,
  ListMyProjectsUseCase,
  ListPublicProjectsUseCase,
  ListPublicProjectFiltersUseCase,
  SearchSemanticProjectsUseCase,
  ListRecommendedProjectsUseCase,
  GetProjectUseCase,
  GetPublicProjectUseCase,
  UpdateProjectUseCase,
  DeleteProjectUseCase,
  SubmitProjectUseCase,
  ChangeProjectPublicationUseCase,
];

const interactionUseCases = [
  GetProjectInteractionUseCase,
  SetProjectLikeUseCase,
  SetProjectFavoriteUseCase,
  ListFavoriteProjectsUseCase,
  ListLikedProjectsUseCase,
];

const collaborationUseCases = [
  InviteParticipantUseCase,
  ListProjectInvitationsUseCase,
  ListMyInvitationsUseCase,
  CancelInvitationUseCase,
  RespondToInvitationUseCase,
  ListProjectMembersUseCase,
  RemoveProjectMemberUseCase,
];

const fileUseCases = [
  UploadProjectFileUseCase,
  AddProjectFileVersionUseCase,
  DeleteProjectFileUseCase,
  ListProjectFilesUseCase,
  ListProjectFileVersionsUseCase,
  DownloadProjectFileUseCase,
  DownloadPublicProjectFileUseCase,
];

const reviewUseCases = [
  AddProjectFeedbackUseCase,
  ListProjectFeedbackUseCase,
  SubmitProjectReviewUseCase,
  ListProjectReviewsUseCase,
  ListProjectActivityUseCase,
];

export const PROJECT_USE_CASE_PROVIDERS = [
  ...catalogUseCases,
  ...interactionUseCases,
  ...collaborationUseCases,
  ...fileUseCases,
  ...reviewUseCases,
];
