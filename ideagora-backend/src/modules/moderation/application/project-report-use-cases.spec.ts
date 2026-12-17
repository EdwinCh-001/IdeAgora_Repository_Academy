import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ListProjectReportsUseCase } from './list-project-reports.use-case.js';
import { ModerateProjectReportUseCase } from './moderate-project-report.use-case.js';
import { ReportProjectUseCase } from './report-project.use-case.js';
import type {
  ProjectReportRecord,
  ProjectReportRepository,
} from '../domain/project-report-repository.js';

const report: ProjectReportRecord = {
  id: 'report-1',
  projectId: 'project-1',
  projectTitle: 'Proyecto académico',
  reason: 'SPAM',
  details: null,
  status: 'PENDING',
  resolution: null,
  createdAt: new Date('2026-12-01T10:00:00.000Z'),
  reviewedAt: null,
  reporter: {
    id: 'reporter-1',
    firstName: 'Ana',
    lastName: 'Pérez',
    email: 'ana@university.edu',
  },
  reviewedBy: null,
  projectStatus: 'PUBLISHED',
  universityId: 'university-1',
  universityName: 'Universidad 1',
};

function repositoryMock(
  overrides: Partial<ProjectReportRepository> = {},
): ProjectReportRepository {
  return {
    reportProject: vi.fn(),
    listReports: vi.fn(),
    moderateReport: vi.fn(),
    ...overrides,
  };
}

describe('project report use cases', () => {
  it('creates a report and includes the generic confirmation', async () => {
    const reportProject = vi
      .fn()
      .mockResolvedValue({ ok: true, value: report });
    const useCase = new ReportProjectUseCase(
      repositoryMock({ reportProject }),
    );

    const result = await useCase.execute({
      reporterId: 'reporter-1',
      projectId: 'project-1',
      reason: 'SPAM',
      details: null,
    });

    expect(result.report).toEqual(report);
    expect(result.message).toMatch(/fue registrada/i);
    expect(reportProject).toHaveBeenCalledWith(
      expect.objectContaining({
        reporterId: 'reporter-1',
        projectId: 'project-1',
        reason: 'SPAM',
      }),
    );
  });

  it('rejects duplicate pending reports with a conflict', async () => {
    const useCase = new ReportProjectUseCase(
      repositoryMock({
        reportProject: vi
          .fn()
          .mockResolvedValue({ ok: false, reason: 'DUPLICATE' }),
      }),
    );

    await expect(
      useCase.execute({
        reporterId: 'reporter-1',
        projectId: 'project-1',
        reason: 'SPAM',
        details: null,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('forbids report listing when the actor has no administrative scope', async () => {
    const useCase = new ListProjectReportsUseCase(
      repositoryMock({ listReports: vi.fn().mockResolvedValue(null) }),
    );

    await expect(
      useCase.execute('user-1', 'STUDENT'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rejects moderation actions that do not match the report state', async () => {
    const useCase = new ModerateProjectReportUseCase(
      repositoryMock({
        moderateReport: vi
          .fn()
          .mockResolvedValue({ ok: false, reason: 'INVALID_STATE' }),
      }),
    );

    await expect(
      useCase.execute({
        actor: {
          id: 'admin-1',
          firstName: 'Local',
          lastName: 'Admin',
          role: 'ADMIN_LOCAL',
          ipAddress: null,
        },
        reportId: 'report-1',
        action: 'HIDE',
        resolution: null,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
