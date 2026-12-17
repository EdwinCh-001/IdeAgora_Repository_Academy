export interface AnalyticsScope {
  type: 'GLOBAL' | 'UNIVERSITY'
  universityId: string | null
  universityName: string | null
  campusId: string | null
  campusName: string | null
}

export interface AnalyticsStatusCount {
  status: string
  count: number
}

export interface AnalyticsCareerMetric {
  id: string
  name: string
  count: number
}

export interface AnalyticsKeywordMetric {
  keyword: string
  count: number
}

export interface AnalyticsTopProject {
  id: string
  title: string
  universityName: string
  likeCount: number
  favoriteCount: number
  viewCount: number
  downloadCount: number
}

export interface AnalyticsOverview {
  scope: AnalyticsScope
  users: {
    total: number
    active: number
    suspended: number
    pending: number
  }
  universities: { active: number }
  campuses: { active: number }
  projects: {
    total: number
    byStatus: AnalyticsStatusCount[]
  }
  topCareers: AnalyticsCareerMetric[]
  topKeywords: AnalyticsKeywordMetric[]
  topProjects: AnalyticsTopProject[]
  interactions: {
    views: number
    downloads: number
  }
}
