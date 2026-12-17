export type DirectorProfileValidationStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'

export interface DirectorProfileDocument {
  id: string
  fileName: string
  sizeBytes: number
  uploadedAt: string
}

export interface DirectorAcademicDegree {
  title: string
  institution: string
  year: string
}

export interface DirectorWorkExperience {
  position: string
  institution: string
  period: string
  description: string
}

export interface DirectorProfile {
  id: string
  summary: string
  specializations: string[]
  academicDegrees: DirectorAcademicDegree[]
  workExperience: DirectorWorkExperience[]
  externalLinks: string[]
  validationStatus: DirectorProfileValidationStatus
  rejectionReason: string | null
  updatedAt: string
  documents: DirectorProfileDocument[]
}

export interface DirectorProfileDraft {
  summary: string
  specializations: string[]
  academicDegrees: DirectorAcademicDegree[]
  workExperience: DirectorWorkExperience[]
  externalLinks: string[]
}

export interface DirectorReviewProfile extends DirectorProfile {
  director: {
    id: string
    firstName: string
    lastName: string
    email: string
    universityName: string | null
    campusName: string | null
    role: 'STUDENT' | 'DIRECTOR'
  }
}

export type DirectorProfileReviewDecision = 'APPROVED' | 'REJECTED'
