import { Injectable } from '@nestjs/common';
import {
  notification_type,
  project_review_decision,
  project_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectFeedbackRepository as ProjectFeedbackPort,
  ProjectReviewRepository as ProjectReviewPort,
  ProjectActor,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectResult,
  ProjectReview,
  ProjectReviewDecision,
} from '../domain/project-repository.js';
import {
  PrismaProjectRepositorySupport,
  activeProjectStatuses,
  feedbackSelect,
  reviewSelect,
} from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectFeedbackRepository
  extends PrismaProjectRepositorySupport
  implements ProjectFeedbackPort, ProjectReviewPort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async addFeedback(input: {
    actor: ProjectActor;
    projectId: string;
    category: ProjectFeedbackCategory;
    body: string;
    now: Date;
  }): Promise<ProjectResult<ProjectFeedback>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (!access) {
        return this.failure('NOT_FOUND');
      }
      if (!activeProjectStatuses.includes(access.status)) {
        return this.failure('INVALID_STATE');
      }
      const feedback = await transaction.project_feedback.create({
        data: {
          project_id: input.projectId,
          author_id: input.actor.id,
          category: input.category,
          body: input.body,
          created_at: input.now,
        },
        select: feedbackSelect,
      });
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FEEDBACK_ADDED',
        projectId: input.projectId,
        metadata: {
          feedback_id: feedback.id,
          category: input.category,
        },
      });
      return { ok: true, value: this.mapFeedback(feedback) };
    });
  }

  async listFeedback(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFeedback[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const feedback = await this.prisma.project_feedback.findMany({
      where: { project_id: projectId },
      select: feedbackSelect,
      orderBy: { created_at: 'asc' },
    });
    return {
      ok: true,
      value: feedback.map((entry) => this.mapFeedback(entry)),
    };
  }

  async addReview(input: {
    actor: ProjectActor;
    projectId: string;
    decision: ProjectReviewDecision;
    comments: string;
    now: Date;
  }): Promise<ProjectResult<ProjectReview>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findUnique({
        where: { id: input.projectId },
        select: {
          id: true,
          title: true,
          owner_id: true,
          status: true,
          director_id: true,
          _count: {
            select: { files: { where: { is_current: true } } },
          },
        },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (
        input.actor.role !== 'DIRECTOR' ||
        project.director_id !== input.actor.id
      ) {
        return this.failure('FORBIDDEN');
      }
      if (project.status !== project_status.IN_REVIEW) {
        return this.failure('INVALID_STATE');
      }
      if (input.decision === 'APPROVED' && project._count.files === 0) {
        return this.failure('FILES_REQUIRED');
      }

      const review = await transaction.project_reviews.create({
        data: {
          project_id: input.projectId,
          reviewer_id: input.actor.id,
          decision:
            input.decision === 'APPROVED'
              ? project_review_decision.APPROVED
              : input.decision === 'CHANGES_REQUESTED'
                ? project_review_decision.CHANGES_REQUESTED
                : project_review_decision.REJECTED,
          comments: input.comments,
          created_at: input.now,
        },
        select: reviewSelect,
      });
      const nextStatus =
        input.decision === 'APPROVED'
          ? project_status.APPROVED
          : input.decision === 'CHANGES_REQUESTED'
            ? project_status.CHANGES_REQUESTED
            : project_status.REJECTED;
      const changed = await transaction.projects.updateMany({
        where: {
          id: input.projectId,
          director_id: input.actor.id,
          status: project_status.IN_REVIEW,
        },
        data: {
          status: nextStatus,
          approved_at: input.decision === 'APPROVED' ? input.now : null,
          updated_at: input.now,
        },
      });
      if (changed.count !== 1) {
        return this.failure('INVALID_STATE');
      }
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_REVIEW_RECORDED',
        projectId: input.projectId,
        metadata: {
          review_id: review.id,
          decision: input.decision,
          status: nextStatus,
        },
      });
      await transaction.notifications.create({
        data: {
          user_id: project.owner_id,
          type: notification_type.PROJECT_REVIEW_DECISION,
          title:
            input.decision === 'APPROVED'
              ? 'Proyecto aprobado'
              : input.decision === 'CHANGES_REQUESTED'
                ? 'Cambios solicitados en tu proyecto'
                : 'Proyecto rechazado',
          message:
            input.decision === 'APPROVED'
              ? `Tu proyecto "${project.title}" fue aprobado por el director y ya puede publicarse.`
              : input.decision === 'CHANGES_REQUESTED'
                ? `El director solicitó cambios en "${project.title}". Revisa la retroalimentación.`
                : `Tu proyecto "${project.title}" fue rechazado. Revisa los comentarios del director.`,
          entity_type: 'PROJECT',
          entity_id: input.projectId,
          created_at: input.now,
        },
      });
      return { ok: true, value: this.mapReview(review) };
    });
  }

  async listReviews(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectReview[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const reviews = await this.prisma.project_reviews.findMany({
      where: { project_id: projectId },
      select: reviewSelect,
      orderBy: { created_at: 'asc' },
    });
    return { ok: true, value: reviews.map((review) => this.mapReview(review)) };
  }
}
