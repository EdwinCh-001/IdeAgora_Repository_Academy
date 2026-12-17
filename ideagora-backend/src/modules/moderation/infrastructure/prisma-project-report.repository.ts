import { Injectable } from '@nestjs/common';
import {
  Prisma,
  notification_type,
  project_report_reason,
  project_report_status,
  project_status,
  user_role,
  user_status,
} from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectReportAction,
  ProjectReportReason,
  ProjectReportRecord,
  ProjectReportRepository,
  ProjectReportResult,
  ReportActor,
} from '../domain/project-report-repository.js';

const reportSelect = {
  id: true,
  project_id: true,
  reason: true,
  details: true,
  status: true,
  resolution: true,
  created_at: true,
  reviewed_at: true,
  reporter: {
    select: { id: true, first_name: true, last_name: true, email: true },
  },
  reviewer: {
    select: { id: true, first_name: true, last_name: true, email: true },
  },
  projects: {
    select: {
      title: true,
      status: true,
      university_id: true,
      campus_id: true,
      owner_id: true,
      universities: { select: { name: true } },
    },
  },
} satisfies Prisma.project_reportsSelect;

type ReportRow = Prisma.project_reportsGetPayload<{ select: typeof reportSelect }>;

interface ManagerRecord {
  id: string;
  role: user_role;
  universityId: string | null;
  campusId: string | null;
}

@Injectable()
export class PrismaProjectReportRepository implements ProjectReportRepository {
  constructor(private readonly prisma: PrismaService) {}

  async reportProject(input: {
    reporterId: string;
    projectId: string;
    reason: ProjectReportReason;
    details: string | null;
    now: Date;
  }): Promise<ProjectReportResult<ProjectReportRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const project = await transaction.projects.findFirst({
        where: { id: input.projectId, status: project_status.PUBLISHED },
        select: { id: true, owner_id: true },
      });
      if (!project) {
        return this.failure('NOT_FOUND');
      }
      if (project.owner_id === input.reporterId) {
        return this.failure('FORBIDDEN');
      }

      const existing = await transaction.project_reports.findFirst({
        where: {
          project_id: input.projectId,
          reporter_id: input.reporterId,
          status: {
            in: [
              project_report_status.PENDING,
              project_report_status.ESCALATED,
            ],
          },
        },
        select: { id: true },
      });
      if (existing) {
        return this.failure('DUPLICATE');
      }

      const created = await transaction.project_reports.create({
        data: {
          project_id: input.projectId,
          reporter_id: input.reporterId,
          reason: input.reason as project_report_reason,
          details: input.details,
          status: project_report_status.PENDING,
          created_at: input.now,
        },
        select: { id: true },
      });
      const report = await transaction.project_reports.findUniqueOrThrow({
        where: { id: created.id },
        select: reportSelect,
      });
      return { ok: true, value: this.mapReport(report) };
    });
  }

  async listReports(
    actorId: string,
    role: ReportActor['role'],
  ): Promise<ProjectReportRecord[] | null> {
    const manager = await this.findManager(this.prisma, actorId, role);
    if (!manager) {
      return null;
    }
    const reports = await this.prisma.project_reports.findMany({
      where: this.reportScopeWhere(manager),
      select: reportSelect,
      orderBy: { created_at: 'desc' },
      take: 200,
    });
    return reports.map((report) => this.mapReport(report));
  }

  async moderateReport(input: {
    actor: ReportActor;
    reportId: string;
    action: ProjectReportAction;
    resolution: string | null;
    now: Date;
  }): Promise<ProjectReportResult<ProjectReportRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const manager = await this.findManager(
        transaction,
        input.actor.id,
        input.actor.role,
      );
      if (!manager) {
        return this.failure('FORBIDDEN');
      }
      const report = await transaction.project_reports.findFirst({
        where: { id: input.reportId, ...this.reportScopeWhere(manager) },
        select: reportSelect,
      });
      if (!report) {
        return this.failure('NOT_FOUND');
      }

      const isOpen =
        report.status === project_report_status.PENDING ||
        report.status === project_report_status.ESCALATED;
      const resolution =
        input.resolution?.trim() ||
        this.defaultResolution(input.action, report.projects.title);

      if (input.action === 'HIDE') {
        if (!isOpen || report.projects.status !== project_status.PUBLISHED) {
          return this.failure('INVALID_STATE');
        }
        const hidden = await transaction.projects.updateMany({
          where: { id: report.project_id, status: project_status.PUBLISHED },
          data: { status: project_status.HIDDEN, updated_at: input.now },
        });
        if (hidden.count !== 1) {
          return this.failure('INVALID_STATE');
        }
        await transaction.project_reports.updateMany({
          where: {
            project_id: report.project_id,
            status: {
              in: [
                project_report_status.PENDING,
                project_report_status.ESCALATED,
              ],
            },
          },
          data: {
            status: project_report_status.RESOLVED,
            reviewed_by: input.actor.id,
            reviewed_at: input.now,
            resolution,
          },
        });
        await this.notifyOwner(transaction, report, 'HIDDEN', resolution, input.now);
      } else if (input.action === 'RESTORE') {
        if (report.projects.status !== project_status.HIDDEN) {
          return this.failure('INVALID_STATE');
        }
        await transaction.projects.update({
          where: { id: report.project_id },
          data: { status: project_status.PUBLISHED, updated_at: input.now },
        });
        await transaction.project_reports.update({
          where: { id: report.id },
          data: {
            status: project_report_status.RESOLVED,
            reviewed_by: input.actor.id,
            reviewed_at: input.now,
            resolution,
          },
        });
        await this.notifyOwner(transaction, report, 'RESTORED', resolution, input.now);
      } else if (input.action === 'DISMISS') {
        if (!isOpen) {
          return this.failure('INVALID_STATE');
        }
        await transaction.project_reports.update({
          where: { id: report.id },
          data: {
            status: project_report_status.DISMISSED,
            reviewed_by: input.actor.id,
            reviewed_at: input.now,
            resolution,
          },
        });
      } else {
        if (report.status !== project_report_status.PENDING) {
          return this.failure('INVALID_STATE');
        }
        await transaction.project_reports.update({
          where: { id: report.id },
          data: {
            status: project_report_status.ESCALATED,
            reviewed_by: input.actor.id,
            reviewed_at: input.now,
            resolution,
          },
        });
      }

      await this.writeAudit(transaction, input.actor, {
        action: `PROJECT_REPORT_${input.action}`,
        reportId: report.id,
        metadata: {
          project_id: report.project_id,
          project_title: report.projects.title,
          previous_status: report.status,
          resolution,
        },
      });

      const updated = await transaction.project_reports.findUniqueOrThrow({
        where: { id: report.id },
        select: reportSelect,
      });
      return { ok: true, value: this.mapReport(updated) };
    });
  }

  private async notifyOwner(
    transaction: Prisma.TransactionClient,
    report: ReportRow,
    outcome: 'HIDDEN' | 'RESTORED',
    resolution: string,
    now: Date,
  ): Promise<void> {
    await transaction.notifications.create({
      data: {
        user_id: report.projects.owner_id,
        type: notification_type.PROJECT_MODERATION,
        title:
          outcome === 'HIDDEN'
            ? 'Tu proyecto fue ocultado'
            : 'Tu proyecto fue restaurado',
        message:
          outcome === 'HIDDEN'
            ? `El proyecto "${report.projects.title}" fue ocultado tras una revisión de moderación. ${resolution}`.slice(
                0,
                500,
              )
            : `El proyecto "${report.projects.title}" volvió a estar publicado tras la revisión de moderación. ${resolution}`.slice(
                0,
                500,
              ),
        entity_type: 'PROJECT',
        entity_id: report.project_id,
        created_at: now,
      },
    });
  }

  private async findManager(
    client: PrismaService | Prisma.TransactionClient,
    actorId: string,
    role: ReportActor['role'],
  ): Promise<ManagerRecord | null> {
    const manager = await client.users.findFirst({
      where: { id: actorId, role, status: user_status.ACTIVE },
      select: {
        id: true,
        role: true,
        university_id: true,
        campus_id: true,
        campuses: { select: { university_id: true } },
      },
    });
    if (
      !manager ||
      (manager.role !== user_role.ADMIN_GLOBAL &&
        manager.role !== user_role.ADMIN_LOCAL) ||
      (manager.role === user_role.ADMIN_LOCAL && !manager.university_id) ||
      (manager.campus_id !== null &&
        manager.campuses?.university_id !== manager.university_id)
    ) {
      return null;
    }
    return {
      id: manager.id,
      role: manager.role,
      universityId: manager.university_id,
      campusId: manager.campus_id,
    };
  }

  private reportScopeWhere(
    manager: ManagerRecord,
  ): Prisma.project_reportsWhereInput {
    if (manager.role === user_role.ADMIN_GLOBAL) {
      return {};
    }
    return {
      projects: {
        is: {
          university_id: manager.universityId ?? undefined,
          ...(manager.campusId ? { campus_id: manager.campusId } : {}),
        },
      },
    };
  }

  private defaultResolution(
    action: ProjectReportAction,
    projectTitle: string,
  ): string {
    if (action === 'HIDE') {
      return `Proyecto "${projectTitle}" ocultado por moderación.`;
    }
    if (action === 'RESTORE') {
      return `Proyecto "${projectTitle}" restaurado por moderación.`;
    }
    if (action === 'ESCALATE') {
      return 'Denuncia escalada para revisión global.';
    }
    return 'Denuncia revisada sin acciones sobre el proyecto.';
  }

  private mapReport(report: ReportRow): ProjectReportRecord {
    return {
      id: report.id,
      projectId: report.project_id,
      projectTitle: report.projects.title,
      reason: report.reason,
      details: report.details,
      status: report.status,
      resolution: report.resolution,
      createdAt: report.created_at,
      reviewedAt: report.reviewed_at,
      reporter: {
        id: report.reporter.id,
        firstName: report.reporter.first_name,
        lastName: report.reporter.last_name,
        email: report.reporter.email,
      },
      reviewedBy: report.reviewer
        ? {
            id: report.reviewer.id,
            firstName: report.reviewer.first_name,
            lastName: report.reviewer.last_name,
            email: report.reviewer.email,
          }
        : null,
      projectStatus: report.projects.status,
      universityId: report.projects.university_id,
      universityName: report.projects.universities?.name ?? '',
    };
  }

  private failure(reason: 'NOT_FOUND' | 'FORBIDDEN' | 'DUPLICATE' | 'INVALID_STATE') {
    return { ok: false as const, reason };
  }

  private async writeAudit(
    transaction: Prisma.TransactionClient,
    actor: ReportActor,
    event: {
      action: string;
      reportId: string;
      metadata: Prisma.InputJsonObject;
    },
  ): Promise<void> {
    await transaction.audit_logs.create({
      data: {
        actor_id: actor.id,
        actor_name: `${actor.firstName} ${actor.lastName}`.slice(0, 200),
        action: event.action,
        entity_type: 'PROJECT_REPORT',
        entity_id: event.reportId,
        metadata: event.metadata,
        ip_address: actor.ipAddress ?? undefined,
      },
    });
  }
}
