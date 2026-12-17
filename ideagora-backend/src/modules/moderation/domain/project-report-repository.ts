import type { UserRole } from '../../authentication/domain/authentication-repository.js';

export type ProjectReportReason =
  | 'SPAM'
  | 'INAPPROPRIATE'
  | 'COPYRIGHT'
  | 'MISLEADING'
  | 'OTHER';

export type ProjectReportStatus =
  | 'PENDING'
  | 'ESCALATED'
  | 'DISMISSED'
  | 'RESOLVED';

export type ProjectReportAction =
  | 'HIDE'
  | 'RESTORE'
  | 'DISMISS'
  | 'ESCALATE';

export type ProjectReportFailure =
  | 'NOT_FOUND'
  | 'FORBIDDEN'
  | 'DUPLICATE'
  | 'INVALID_STATE';

export interface ReportActor {
  id: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  ipAddress: string | null;
}

export interface ReportPerson {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface ProjectReportRecord {
  id: string;
  projectId: string;
  projectTitle: string;
  reason: ProjectReportReason;
  details: string | null;
  status: ProjectReportStatus;
  resolution: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
  reporter: ReportPerson;
  reviewedBy: ReportPerson | null;
  projectStatus: string;
  universityId: string;
  universityName: string;
}

export type ProjectReportResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: ProjectReportFailure };

export interface ProjectReportRepository {
  reportProject(input: {
    reporterId: string;
    projectId: string;
    reason: ProjectReportReason;
    details: string | null;
    now: Date;
  }): Promise<ProjectReportResult<ProjectReportRecord>>;
  listReports(actorId: string, role: UserRole): Promise<ProjectReportRecord[] | null>;
  moderateReport(input: {
    actor: ReportActor;
    reportId: string;
    action: ProjectReportAction;
    resolution: string | null;
    now: Date;
  }): Promise<ProjectReportResult<ProjectReportRecord>>;
}

export const PROJECT_REPORT_REPOSITORY = Symbol('PROJECT_REPORT_REPOSITORY');
