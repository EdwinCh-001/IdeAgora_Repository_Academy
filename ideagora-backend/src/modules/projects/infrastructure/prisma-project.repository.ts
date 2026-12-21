import { Injectable } from '@nestjs/common';
import type { ProjectRepository } from '../domain/project-repository.js';
import { PrismaProjectCatalogRepository } from './prisma-project-catalog.repository.js';
import { PrismaProjectInteractionRepository } from './prisma-project-interaction.repository.js';
import { PrismaProjectCollaborationRepository } from './prisma-project-collaboration.repository.js';
import { PrismaProjectFileRepository } from './prisma-project-file.repository.js';
import { PrismaProjectFeedbackRepository } from './prisma-project-feedback.repository.js';
import { PrismaProjectActivityRepository } from './prisma-project-activity.repository.js';

@Injectable()
export class PrismaProjectRepository implements ProjectRepository {
  private readonly catalog: PrismaProjectCatalogRepository;
  private readonly interactions: PrismaProjectInteractionRepository;
  private readonly collaboration: PrismaProjectCollaborationRepository;
  private readonly files: PrismaProjectFileRepository;
  private readonly feedback: PrismaProjectFeedbackRepository;
  private readonly activity: PrismaProjectActivityRepository;

  constructor(
    catalog: PrismaProjectCatalogRepository,
    interactions: PrismaProjectInteractionRepository,
    collaboration: PrismaProjectCollaborationRepository,
    files: PrismaProjectFileRepository,
    feedback: PrismaProjectFeedbackRepository,
    activity: PrismaProjectActivityRepository,
  ) {
    this.catalog = catalog;
    this.interactions = interactions;
    this.collaboration = collaboration;
    this.files = files;
    this.feedback = feedback;
    this.activity = activity;
    this.resolveAcademicScope = this.catalog.resolveAcademicScope.bind(
      this.catalog,
    );
    this.createProject = this.catalog.createProject.bind(this.catalog);
    this.listProjectsForUser = this.catalog.listProjectsForUser.bind(
      this.catalog,
    );
    this.findProjectForActor = this.catalog.findProjectForActor.bind(
      this.catalog,
    );
    this.findProjectForPublic = this.catalog.findProjectForPublic.bind(
      this.catalog,
    );
    this.listPublicProjects = this.catalog.listPublicProjects.bind(
      this.catalog,
    );
    this.listPublicProjectFilters = this.catalog.listPublicProjectFilters.bind(
      this.catalog,
    );
    this.updateProject = this.catalog.updateProject.bind(this.catalog);
    this.deleteProject = this.catalog.deleteProject.bind(this.catalog);
    this.submitProject = this.catalog.submitProject.bind(this.catalog);
    this.changePublication = this.catalog.changePublication.bind(this.catalog);
    this.findProjectInteraction = this.interactions.findProjectInteraction.bind(
      this.interactions,
    );
    this.setProjectLike = this.interactions.setProjectLike.bind(
      this.interactions,
    );
    this.setProjectFavorite = this.interactions.setProjectFavorite.bind(
      this.interactions,
    );
    this.listFavoriteProjects = this.interactions.listFavoriteProjects.bind(
      this.interactions,
    );
    this.listLikedProjects = this.interactions.listLikedProjects.bind(
      this.interactions,
    );
    this.registerProjectView = this.interactions.registerProjectView.bind(
      this.interactions,
    );
    this.registerProjectDownload =
      this.interactions.registerProjectDownload.bind(this.interactions);
    this.inviteParticipant = this.collaboration.inviteParticipant.bind(
      this.collaboration,
    );
    this.listProjectInvitations =
      this.collaboration.listProjectInvitations.bind(this.collaboration);
    this.listInvitationsForUser =
      this.collaboration.listInvitationsForUser.bind(this.collaboration);
    this.cancelInvitation = this.collaboration.cancelInvitation.bind(
      this.collaboration,
    );
    this.respondToInvitation = this.collaboration.respondToInvitation.bind(
      this.collaboration,
    );
    this.listMembers = this.collaboration.listMembers.bind(this.collaboration);
    this.removeMember = this.collaboration.removeMember.bind(
      this.collaboration,
    );
    this.createFile = this.files.createFile.bind(this.files);
    this.createFileVersion = this.files.createFileVersion.bind(this.files);
    this.deleteFile = this.files.deleteFile.bind(this.files);
    this.listFiles = this.files.listFiles.bind(this.files);
    this.listFileVersions = this.files.listFileVersions.bind(this.files);
    this.findFileForDownload = this.files.findFileForDownload.bind(this.files);
    this.findPublicFileForDownload = this.files.findPublicFileForDownload.bind(
      this.files,
    );
    this.addFeedback = this.feedback.addFeedback.bind(this.feedback);
    this.listFeedback = this.feedback.listFeedback.bind(this.feedback);
    this.addReview = this.feedback.addReview.bind(this.feedback);
    this.listReviews = this.feedback.listReviews.bind(this.feedback);
    this.listProjectActivity = this.activity.listProjectActivity.bind(
      this.activity,
    );
  }

  readonly resolveAcademicScope!: ProjectRepository['resolveAcademicScope'];
  readonly createProject!: ProjectRepository['createProject'];
  readonly listProjectsForUser!: ProjectRepository['listProjectsForUser'];
  readonly findProjectForActor!: ProjectRepository['findProjectForActor'];
  readonly findProjectForPublic!: ProjectRepository['findProjectForPublic'];
  readonly listPublicProjects!: ProjectRepository['listPublicProjects'];
  readonly listPublicProjectFilters!: ProjectRepository['listPublicProjectFilters'];
  readonly updateProject!: ProjectRepository['updateProject'];
  readonly deleteProject!: ProjectRepository['deleteProject'];
  readonly submitProject!: ProjectRepository['submitProject'];
  readonly changePublication!: ProjectRepository['changePublication'];
  readonly findProjectInteraction!: ProjectRepository['findProjectInteraction'];
  readonly setProjectLike!: ProjectRepository['setProjectLike'];
  readonly setProjectFavorite!: ProjectRepository['setProjectFavorite'];
  readonly listFavoriteProjects!: ProjectRepository['listFavoriteProjects'];
  readonly listLikedProjects!: ProjectRepository['listLikedProjects'];
  readonly registerProjectView!: ProjectRepository['registerProjectView'];
  readonly registerProjectDownload!: ProjectRepository['registerProjectDownload'];
  readonly inviteParticipant!: ProjectRepository['inviteParticipant'];
  readonly listProjectInvitations!: ProjectRepository['listProjectInvitations'];
  readonly listInvitationsForUser!: ProjectRepository['listInvitationsForUser'];
  readonly cancelInvitation!: ProjectRepository['cancelInvitation'];
  readonly respondToInvitation!: ProjectRepository['respondToInvitation'];
  readonly listMembers!: ProjectRepository['listMembers'];
  readonly removeMember!: ProjectRepository['removeMember'];
  readonly createFile!: ProjectRepository['createFile'];
  readonly createFileVersion!: ProjectRepository['createFileVersion'];
  readonly deleteFile!: ProjectRepository['deleteFile'];
  readonly listFiles!: ProjectRepository['listFiles'];
  readonly listFileVersions!: ProjectRepository['listFileVersions'];
  readonly findFileForDownload!: ProjectRepository['findFileForDownload'];
  readonly findPublicFileForDownload!: ProjectRepository['findPublicFileForDownload'];
  readonly addFeedback!: ProjectRepository['addFeedback'];
  readonly listFeedback!: ProjectRepository['listFeedback'];
  readonly addReview!: ProjectRepository['addReview'];
  readonly listReviews!: ProjectRepository['listReviews'];
  readonly listProjectActivity!: ProjectRepository['listProjectActivity'];
}
