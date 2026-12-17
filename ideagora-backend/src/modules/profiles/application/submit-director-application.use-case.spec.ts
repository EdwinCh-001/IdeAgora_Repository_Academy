import { BadRequestException } from '@nestjs/common';
import type {
  DirectorProfileActor,
  DirectorProfileRecord,
  DirectorProfileRepository,
} from '../domain/director-profile-repository.js';
import { SubmitDirectorApplicationUseCase } from './submit-director-application.use-case.js';

const applicant: DirectorProfileActor = {
  id: 'student-id',
  firstName: 'Ada',
  lastName: 'Lovelace',
  ipAddress: '127.0.0.1',
  role: 'STUDENT',
};

const draft: DirectorProfileRecord = {
  id: 'profile-id',
  summary: 'Trayectoria profesional de más de diez años.',
  specializations: ['Investigación'],
  academicDegrees: [
    { title: 'Maestría', institution: 'Universidad', year: '' },
  ],
  workExperience: [
    {
      position: 'Docente universitaria',
      institution: 'Universidad',
      period: '',
      description: '',
    },
  ],
  externalLinks: [],
  validationStatus: 'DRAFT',
  rejectionReason: null,
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  documents: [
    {
      id: 'document-id',
      fileName: 'respaldo.pdf',
      sizeBytes: 1200,
      uploadedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  ],
};

function createUseCase(profile: DirectorProfileRecord | null = draft) {
  const submitApplication = vi.fn().mockResolvedValue({
    ...draft,
    validationStatus: 'PENDING',
  });
  const repository: DirectorProfileRepository = {
    findForDirector: vi.fn().mockResolvedValue(profile),
    saveForDirector: vi.fn(),
    submitApplication,
    addDocument: vi.fn(),
    findDocumentForDirector: vi.fn(),
    listPendingForAdministrator: vi.fn(),
    findPendingForAdministrator: vi.fn(),
    findDocumentForAdministrator: vi.fn(),
    reviewProfile: vi.fn(),
  };
  return {
    useCase: new SubmitDirectorApplicationUseCase(repository),
    submitApplication,
  };
}

describe('SubmitDirectorApplicationUseCase', () => {
  it('does not send an incomplete application without a supporting document', async () => {
    const { useCase, submitApplication } = createUseCase({
      ...draft,
      documents: [],
    });

    await expect(useCase.execute(applicant)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(submitApplication).not.toHaveBeenCalled();
  });

  it('sends a complete application for review', async () => {
    const { useCase, submitApplication } = createUseCase();

    const result = await useCase.execute(applicant);

    expect(result.validationStatus).toBe('PENDING');
    expect(submitApplication).toHaveBeenCalledWith(
      applicant,
      'profile-id',
      expect.any(Date),
    );
  });
});
