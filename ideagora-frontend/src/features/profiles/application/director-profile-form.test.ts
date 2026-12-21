import { describe, expect, it } from 'vitest'
import {
  firstIncompleteStep,
  hasInvalidAcademicYear,
  hasPartialAcademicDegree,
  hasPartialWorkExperience,
  toProfileDraft,
} from './director-profile-form'
import type { DirectorProfile } from '../types/director-profile'

describe('director profile form mapping', () => {
  it('trims and omits incomplete repeatable entries from the saved draft', () => {
    expect(
      toProfileDraft(
        { summary: '  Resumen profesional  ', externalLinksText: ' https://example.org ' },
        [' Investigación ', '  '],
        [
          { title: ' Maestría ', institution: ' Universidad ', year: ' 2020 ' },
          {
            title: 'Doctorado',
            institution: 'Universidad',
            year: '2024-06-15',
          },
          { title: '', institution: '', year: '' },
        ],
        [
          {
            position: ' Docente ',
            institution: ' Universidad ',
            period: '',
            description: '',
          },
          { position: '', institution: '', period: '', description: '' },
        ],
      ),
    ).toEqual({
      summary: 'Resumen profesional',
      specializations: ['Investigación'],
      academicDegrees: [
        { title: 'Maestría', institution: 'Universidad', year: '2020' },
        { title: 'Doctorado', institution: 'Universidad', year: '2024' },
      ],
      workExperience: [
        {
          position: 'Docente',
          institution: 'Universidad',
          period: '',
          description: '',
        },
      ],
      externalLinks: ['https://example.org'],
    })
  })

  it('detects partial degree and experience rows', () => {
    expect(
      hasPartialAcademicDegree([
        { title: 'Maestría', institution: '', year: '' },
      ]),
    ).toBe(true)
    expect(
      hasPartialWorkExperience([
        { position: '', institution: 'Universidad', period: '', description: '' },
      ]),
    ).toBe(true)
  })

  it('rejects invalid and future academic years', () => {
    expect(
      hasInvalidAcademicYear(
        [{ title: 'Maestría', institution: 'U', year: '2024-06-15' }],
        2025,
      ),
    ).toBe(false)
    expect(
      hasInvalidAcademicYear(
        [{ title: 'Maestría', institution: 'U', year: '2026-01-01' }],
        2025,
      ),
    ).toBe(true)
    expect(
      hasInvalidAcademicYear(
        [{ title: 'Maestría', institution: 'U', year: '2024-02-31' }],
        2025,
      ),
    ).toBe(true)
  })

  it('resumes at the first incomplete wizard step', () => {
    const completeEducation: DirectorProfile = {
      id: 'profile-id',
      summary: 'Resumen profesional válido',
      specializations: ['Investigación'],
      academicDegrees: [{ title: 'Maestría', institution: 'U', year: '' }],
      workExperience: [],
      externalLinks: [],
      validationStatus: 'DRAFT',
      rejectionReason: null,
      updatedAt: '2026-01-01T00:00:00.000Z',
      documents: [],
    }

    expect(firstIncompleteStep(completeEducation)).toBe(2)
    expect(
      firstIncompleteStep({
        ...completeEducation,
        academicDegrees: [
          {
            title: 'Maestría',
            institution: 'U',
            year: `${new Date().getFullYear() + 1}`,
          },
        ],
      }),
    ).toBe(1)
    expect(firstIncompleteStep(null)).toBe(0)
  })
})
