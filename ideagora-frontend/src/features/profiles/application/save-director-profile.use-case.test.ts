import { describe, expect, it, vi } from 'vitest'
import type { DirectorProfile } from '../types/director-profile'
import {
  DirectorProfileWorkflowError,
  saveDirectorProfileUseCase,
  submitDirectorApplicationUseCase,
  type DirectorProfileGateway,
} from './save-director-profile.use-case'

const draftProfile: DirectorProfile = {
  id: 'profile-id',
  summary: 'Trayectoria profesional.',
  specializations: ['Investigación'],
  academicDegrees: [],
  workExperience: [],
  externalLinks: [],
  validationStatus: 'DRAFT',
  rejectionReason: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  documents: [],
}

function createGateway(): DirectorProfileGateway {
  return {
    save: vi.fn().mockResolvedValue(draftProfile),
    uploadDocument: vi.fn().mockResolvedValue(draftProfile),
    submitApplication: vi.fn().mockResolvedValue({
      ...draftProfile,
      validationStatus: 'PENDING',
    }),
  }
}

describe('director profile application workflows', () => {
  it('saves before uploading documents and submits only after those steps', async () => {
    const gateway = createGateway()
    const file = new File(['support'], 'support.pdf', {
      type: 'application/pdf',
    })
    const onProfileSaved = vi.fn()
    const onDocumentUploaded = vi.fn()

    await saveDirectorProfileUseCase({
      gateway,
      draft: {
        summary: draftProfile.summary,
        specializations: draftProfile.specializations,
        academicDegrees: [],
        workExperience: [],
        externalLinks: [],
      },
      files: [file],
      onProfileSaved,
      onDocumentUploaded,
    })
    const submitted = await submitDirectorApplicationUseCase(gateway)

    expect(gateway.save).toHaveBeenCalledTimes(1)
    expect(gateway.uploadDocument).toHaveBeenCalledWith(file)
    expect(onProfileSaved).toHaveBeenCalledWith(draftProfile)
    expect(onDocumentUploaded).toHaveBeenCalledWith(file, draftProfile)
    expect(submitted.validationStatus).toBe('PENDING')
  })

  it('identifies a document-upload failure after preserving the saved profile', async () => {
    const gateway = createGateway()
    vi.mocked(gateway.uploadDocument).mockRejectedValue(new Error('upload failed'))

    await expect(
      saveDirectorProfileUseCase({
        gateway,
        draft: {
          summary: draftProfile.summary,
          specializations: [],
          academicDegrees: [],
          workExperience: [],
          externalLinks: [],
        },
        files: [
          new File(['support'], 'support.pdf', { type: 'application/pdf' }),
        ],
      }),
    ).rejects.toMatchObject({
      name: 'DirectorProfileWorkflowError',
      step: 'upload',
    } satisfies Partial<DirectorProfileWorkflowError>)
  })
})
