import { describe, expect, it, vi } from 'vitest';
import {
  analyticsProjectWhere,
  analyticsUserWhere,
} from './prisma-analytics.repository.js';
import { GetAnalyticsOverviewUseCase } from '../application/get-analytics-overview.use-case.js';
import type { AnalyticsRepository } from '../domain/analytics-repository.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { PrismaAnalyticsRepository } from './prisma-analytics.repository.js';

describe('analytics scope isolation', () => {
  it('does not filter global administrators', () => {
    const scope = {
      type: 'GLOBAL' as const,
      universityId: null,
      campusId: null,
    };

    expect(analyticsProjectWhere(scope)).toEqual({});
    expect(analyticsUserWhere(scope)).toEqual({});
  });

  it('restricts local administrators to their university and campus', () => {
    const scope = {
      type: 'UNIVERSITY' as const,
      universityId: 'university-1',
      campusId: 'campus-1',
    };

    expect(analyticsProjectWhere(scope)).toEqual({
      university_id: 'university-1',
      campus_id: 'campus-1',
    });
    expect(analyticsUserWhere(scope)).toEqual({
      university_id: 'university-1',
      campus_id: 'campus-1',
    });
  });

  it('restricts local administrators without a campus to their university only', () => {
    const scope = {
      type: 'UNIVERSITY' as const,
      universityId: 'university-1',
      campusId: null,
    };

    expect(analyticsProjectWhere(scope)).toEqual({
      university_id: 'university-1',
    });
  });

  it('forbids actors outside an administrative scope', async () => {
    const repository = {
      getOverview: vi.fn().mockResolvedValue(null),
    } as unknown as AnalyticsRepository;
    const useCase = new GetAnalyticsOverviewUseCase(repository);

    await expect(useCase.execute('user-1', 'STUDENT')).rejects.toThrow(
      /ámbito administrativo/,
    );
  });

  it('returns interaction totals for the administrator scope', async () => {
    const projectAggregate = vi.fn().mockResolvedValue({
      _sum: { view_count: 21, download_count: 7 },
    });
    const prisma = {
      users: {
        findFirst: vi.fn().mockResolvedValue({
          id: 'admin-1',
          role: 'ADMIN_LOCAL',
          university_id: 'university-1',
          campus_id: 'campus-1',
          universities: { name: 'Universidad 1', status: 'ACTIVE' },
          campuses: {
            name: 'Sede 1',
            status: 'ACTIVE',
            university_id: 'university-1',
          },
        }),
        groupBy: vi.fn().mockResolvedValue([]),
      },
      projects: {
        groupBy: vi.fn().mockResolvedValue([]),
        findMany: vi.fn().mockResolvedValue([]),
        aggregate: projectAggregate,
      },
      universities: { count: vi.fn() },
      campuses: { count: vi.fn().mockResolvedValue(1) },
      careers: { findMany: vi.fn().mockResolvedValue([]) },
    } as unknown as PrismaService;
    const repository = new PrismaAnalyticsRepository(prisma);

    const overview = await repository.getOverview('admin-1', 'ADMIN_LOCAL');

    expect(overview?.interactions).toEqual({ views: 21, downloads: 7 });
    expect(projectAggregate).toHaveBeenCalledWith({
      where: { university_id: 'university-1', campus_id: 'campus-1' },
      _sum: { view_count: true, download_count: true },
    });
  });
});
