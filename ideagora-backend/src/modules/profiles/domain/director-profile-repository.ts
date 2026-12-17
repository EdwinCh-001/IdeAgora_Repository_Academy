export type DirectorProfileValidationStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED';

export type DirectorProfileReviewDecision = 'APPROVED' | 'REJECTED';

export interface DirectorProfileActor {
  id: string;
  firstName: string;
  lastName: string;
  ipAddress: string | null;
  role: 'ADMIN_GLOBAL' | 'ADMIN_LOCAL' | 'STUDENT' | 'DIRECTOR';
}

export interface DirectorAcademicDegree {
  title: string;
  institution: string;
  year: string;
}

export interface DirectorWorkExperience {
  position: string;
  institution: string;
  period: string;
  description: string;
}

export interface DirectorProfileDraft {
  summary: string;
  specializations: string[];
  academicDegrees: DirectorAcademicDegree[];
  workExperience: DirectorWorkExperience[];
  externalLinks: string[];
}

export interface DirectorProfileDocument {
  id: string;
  fileName: string;
  sizeBytes: number;
  uploadedAt: Date;
}

export interface DirectorProfileRecord extends DirectorProfileDraft {
  id: string;
  validationStatus: DirectorProfileValidationStatus;
  rejectionReason: string | null;
  updatedAt: Date;
  documents: DirectorProfileDocument[];
}

export interface DirectorReviewProfile extends DirectorProfileRecord {
  director: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    universityName: string | null;
    campusName: string | null;
    role: 'STUDENT' | 'DIRECTOR';
  };
}

export interface StoredDirectorDocument {
  id: string;
  fileName: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
}

export interface DirectorProfileRepository {
  findForDirector(userId: string): Promise<DirectorProfileRecord | null>;
  saveForDirector(
    actor: DirectorProfileActor,
    draft: DirectorProfileDraft,
  ): Promise<DirectorProfileRecord>;
  submitApplication(
    actor: DirectorProfileActor,
    profileId: string,
    now: Date,
  ): Promise<DirectorProfileRecord | null>;
  addDocument(
    userId: string,
    document: Omit<StoredDirectorDocument, 'id'>,
    actor: DirectorProfileActor,
  ): Promise<DirectorProfileRecord | null>;
  findDocumentForDirector(
    userId: string,
    documentId: string,
  ): Promise<StoredDirectorDocument | null>;
  listPendingForAdministrator(
    administratorId: string,
  ): Promise<DirectorReviewProfile[] | null>;
  findPendingForAdministrator(
    administratorId: string,
    profileId: string,
  ): Promise<DirectorReviewProfile | null>;
  findDocumentForAdministrator(
    administratorId: string,
    profileId: string,
    documentId: string,
  ): Promise<StoredDirectorDocument | null>;
  reviewProfile(input: {
    actor: DirectorProfileActor;
    profileId: string;
    decision: DirectorProfileReviewDecision;
    reason: string | null;
    now: Date;
  }): Promise<DirectorProfileValidationStatus | null>;
}

export const DIRECTOR_PROFILE_REPOSITORY = Symbol(
  'DIRECTOR_PROFILE_REPOSITORY',
);
