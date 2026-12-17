export type ProjectReportReason =
  | 'SPAM'
  | 'INAPPROPRIATE'
  | 'COPYRIGHT'
  | 'MISLEADING'
  | 'OTHER'

export type ProjectReportStatus =
  | 'PENDING'
  | 'ESCALATED'
  | 'DISMISSED'
  | 'RESOLVED'

export type ProjectReportAction = 'HIDE' | 'RESTORE' | 'DISMISS' | 'ESCALATE'

export interface ReportPerson {
  id: string
  firstName: string
  lastName: string
  email: string
}

export interface ProjectReport {
  id: string
  projectId: string
  projectTitle: string
  reason: ProjectReportReason
  details: string | null
  status: ProjectReportStatus
  resolution: string | null
  createdAt: string
  reviewedAt: string | null
  reporter: ReportPerson
  reviewedBy: ReportPerson | null
  projectStatus: string
  universityId: string
  universityName: string
}

export interface ProjectReportList {
  items: ProjectReport[]
  pendingCount: number
}

export interface ReportProjectResponse {
  message: string
  report: ProjectReport
}
