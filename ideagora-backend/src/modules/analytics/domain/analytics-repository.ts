import type { UserRole } from '../../authentication/domain/authentication-repository.js';

export type AnalyticsScopeType = 'GLOBAL' | 'UNIVERSITY';

export interface AnalyticsScope {
  type: AnalyticsScopeType;
  universityId: string | null;
  campusId: string | null;
}

export interface AnalyticsStatusCount {
  status: string;
  count: number;
}

export interface AnalyticsCareerMetric {
  id: string;
  name: string;
  count: number;
}

export interface AnalyticsKeywordMetric {
  keyword: string;
  count: number;
}

export interface AnalyticsTopProject {
  id: string;
  title: string;
  universityName: string;
  likeCount: number;
  favoriteCount: number;
  viewCount: number;
  downloadCount: number;
}

export interface AnalyticsInteractionTotals {
  views: number;
  downloads: number;
}

export interface AnalyticsOverview {
  scope: {
    type: AnalyticsScopeType;
    universityId: string | null;
    universityName: string | null;
    campusId: string | null;
    campusName: string | null;
  };
  users: {
    total: number;
    active: number;
    suspended: number;
    pending: number;
  };
  universities: { active: number };
  campuses: { active: number };
  projects: {
    total: number;
    byStatus: AnalyticsStatusCount[];
  };
  topCareers: AnalyticsCareerMetric[];
  topKeywords: AnalyticsKeywordMetric[];
  topProjects: AnalyticsTopProject[];
  interactions: AnalyticsInteractionTotals;
}

export interface AnalyticsRepository {
  getOverview(actorId: string, role: UserRole): Promise<AnalyticsOverview | null>;
}

export const ANALYTICS_REPOSITORY = Symbol('ANALYTICS_REPOSITORY');
