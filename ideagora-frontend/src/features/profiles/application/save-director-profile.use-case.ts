import type {
  DirectorProfile,
  DirectorProfileDraft,
} from '../types/director-profile'

export interface DirectorProfileGateway {
  save(draft: DirectorProfileDraft): Promise<DirectorProfile>
  uploadDocument(file: File): Promise<DirectorProfile>
  submitApplication(): Promise<DirectorProfile>
}

export type DirectorProfileWorkflowStep = 'save' | 'upload' | 'submit'

export class DirectorProfileWorkflowError extends Error {
  readonly step: DirectorProfileWorkflowStep
  readonly originalError: unknown

  constructor(
    step: DirectorProfileWorkflowStep,
    originalError: unknown,
  ) {
    super(`Director profile workflow failed during ${step}.`)
    this.name = 'DirectorProfileWorkflowError'
    this.step = step
    this.originalError = originalError
  }
}

interface SaveDirectorProfileInput {
  gateway: DirectorProfileGateway
  draft: DirectorProfileDraft
  files: File[]
  onProfileSaved?: (profile: DirectorProfile) => void
  onDocumentUploaded?: (file: File, profile: DirectorProfile) => void
}

export async function saveDirectorProfileUseCase({
  gateway,
  draft,
  files,
  onProfileSaved,
  onDocumentUploaded,
}: SaveDirectorProfileInput): Promise<DirectorProfile> {
  let profile: DirectorProfile
  try {
    profile = await gateway.save(draft)
  } catch (error) {
    throw new DirectorProfileWorkflowError('save', error)
  }
  onProfileSaved?.(profile)

  for (const file of files) {
    try {
      profile = await gateway.uploadDocument(file)
    } catch (error) {
      throw new DirectorProfileWorkflowError('upload', error)
    }
    onDocumentUploaded?.(file, profile)
  }

  return profile
}

export async function submitDirectorApplicationUseCase(
  gateway: DirectorProfileGateway,
): Promise<DirectorProfile> {
  try {
    return await gateway.submitApplication()
  } catch (error) {
    throw new DirectorProfileWorkflowError('submit', error)
  }
}
