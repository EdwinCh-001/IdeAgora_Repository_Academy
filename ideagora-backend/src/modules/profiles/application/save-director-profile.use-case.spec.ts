import { BadRequestException } from '@nestjs/common';
import type {
  DirectorProfileActor,
  DirectorProfileRepository,
} from '../domain/director-profile-repository.js';
import { SaveDirectorProfileUseCase } from './save-director-profile.use-case.js';

const applicant: DirectorProfileActor = {
  id: 'student-id',
  firstName: 'Ada',
  lastName: 'Lovelace',
  ipAddress: null,
  role: 'STUDENT',
};

const draft = {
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
};

describe('SaveDirectorProfileUseCase', () => {
  it('does not let students alter an application already in review', async () => {
    const saveForDirector = vi.fn()
    const repository = {
      findForDirector: vi.fn().mockResolvedValue({
        validationStatus: 'PENDING',
      }),
      saveForDirector,
    } as unknown as DirectorProfileRepository
    const useCase = new SaveDirectorProfileUseCase(repository)

    await expect(useCase.execute(applicant, draft)).rejects.toBeInstanceOf(
      BadRequestException,
    )
    expect(saveForDirector).not.toHaveBeenCalled()
  })
})
