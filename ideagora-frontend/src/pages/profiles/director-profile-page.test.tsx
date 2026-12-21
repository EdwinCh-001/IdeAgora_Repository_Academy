import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import '@testing-library/jest-dom/vitest'
import { directorProfileApi } from '../../features/profiles'
import type { DirectorProfile } from '../../features/profiles'
import { DirectorProfilePage } from './director-profile-page'

vi.mock('../../features/profiles', async (importOriginal) => ({ ...(await importOriginal()),
  directorProfileApi: {
    get: vi.fn(),
    downloadDocument: vi.fn(),
  },
}))

vi.mock('../../widgets/layout', () => ({
  UserLayout: ({ children }: { children: ReactNode }) => children,
}))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function makeProfile(
  validationStatus: DirectorProfile['validationStatus'],
  documents: DirectorProfile['documents'] = [],
): DirectorProfile {
  return {
    id: 'profile-1',
    summary: 'Profesional con experiencia en investigación aplicada.',
    specializations: ['Investigación'],
    academicDegrees: [
      { title: 'Maestría', institution: 'Universidad', year: '2022' },
    ],
    workExperience: [
      {
        position: 'Investigadora',
        institution: 'Universidad',
        period: '2020 - 2024',
        description: 'Liderazgo de proyectos académicos.',
      },
    ],
    externalLinks: ['https://example.org'],
    validationStatus,
    rejectionReason: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    documents,
  }
}

describe('director profile page', () => {
  it('updates specialization text without losing the input event', async () => {
    vi.mocked(directorProfileApi.get).mockResolvedValue(null)
    const user = userEvent.setup()

    render(
      <DirectorProfilePage
        user={{
          id: 'student-1',
          email: 'student@university.edu',
          firstName: 'Ana',
          lastName: 'Estudiante',
          role: 'STUDENT',
        }}
        directorName="Ana Estudiante"
        onBack={vi.fn()}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      await screen.findByRole('navigation', { name: 'Etapas de la solicitud' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Completa tu solicitud')).toBeInTheDocument()
    expect(screen.queryByText('Pasos de la solicitud')).not.toBeInTheDocument()
    expect(
      screen.getByRole('progressbar', { name: 'Progreso de la hoja de vida' }),
    ).toHaveAttribute('aria-valuenow', '25')
    expect(
      screen.getByText('Solicitud de ascenso').parentElement,
    ).toHaveClass('profile-wizard-header-topline')

    const summary = await screen.findByPlaceholderText(
      'Escribe tu resumen profesional',
    )
    expect(summary).toHaveAttribute('rows', '5')
    await user.type(
      summary,
      'Profesional con experiencia académica.',
    )
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    const specialization = await screen.findByLabelText(
      'Área de especialización 1',
    )
    await user.type(specialization, 'Investigación')

    expect(specialization).toHaveValue('Investigación')
  })

  it('lets the applicant append, replace, and remove pending files', async () => {
    vi.mocked(directorProfileApi.get).mockResolvedValue(
      makeProfile('DRAFT'),
    )
    const user = userEvent.setup({ applyAccept: false })
    render(
      <DirectorProfilePage
        user={{
          id: 'student-1',
          email: 'student@university.edu',
          firstName: 'Ana',
          lastName: 'Estudiante',
          role: 'STUDENT',
        }}
        directorName="Ana Estudiante"
        onBack={vi.fn()}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    const input = await screen.findByLabelText('Selecciona documentos PDF')
    await user.upload(
      input,
      new File(['not a PDF'], 'invalid.txt', { type: 'text/plain' }),
    )
    expect(
      await screen.findByText(/Los archivos deben ser PDF válidos/),
    ).toBeInTheDocument()
    expect(screen.queryByText('invalid.txt')).not.toBeInTheDocument()

    await user.upload(
      input,
      new File(['pdf'], 'curriculum.pdf', { type: 'application/pdf' }),
    )
    expect(await screen.findByText('curriculum.pdf')).toBeInTheDocument()

    await user.upload(
      screen.getByLabelText('Cambiar curriculum.pdf'),
      new File(['pdf'], 'certificado.pdf', { type: 'application/pdf' }),
    )
    expect(await screen.findByText('certificado.pdf')).toBeInTheDocument()
    expect(screen.queryByText('curriculum.pdf')).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Eliminar certificado.pdf' }),
    )
    expect(screen.queryByText('certificado.pdf')).not.toBeInTheDocument()
  })

  it('blocks future academic years with a bounded date picker', async () => {
    const currentYear = new Date().getFullYear()
    vi.mocked(directorProfileApi.get).mockResolvedValue({
      ...makeProfile('DRAFT'),
      academicDegrees: [
        {
          title: 'Maestría',
          institution: 'Universidad',
          year: String(currentYear + 1),
        },
      ],
    })
    const user = userEvent.setup()
    render(
      <DirectorProfilePage
        user={{
          id: 'student-1',
          email: 'student@university.edu',
          firstName: 'Ana',
          lastName: 'Estudiante',
          role: 'STUDENT',
        }}
        directorName="Ana Estudiante"
        onBack={vi.fn()}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    const yearPicker = await screen.findByLabelText('Año de graduación 1')
    expect(yearPicker).toHaveAttribute('type', 'date')
    expect(yearPicker).toHaveAttribute('max', `${currentYear}-12-31`)
    expect(yearPicker).toHaveAttribute('aria-invalid', 'true')

    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(
      await screen.findByText(
        'Selecciona una fecha de graduación válida, no posterior al año actual.',
      ),
    ).toBeInTheDocument()
  })

  it('shows approved director details and document preview without wizard controls', async () => {
    vi.mocked(directorProfileApi.get).mockResolvedValue(
      makeProfile('APPROVED', [
        {
          id: 'document-1',
          fileName: 'certificado.pdf',
          sizeBytes: 1024,
          uploadedAt: '2026-01-01T00:00:00.000Z',
        },
      ]),
    )
    vi.mocked(directorProfileApi.downloadDocument).mockResolvedValue(
      new Blob(['pdf'], { type: 'application/pdf' }),
    )
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:document-preview'),
      revokeObjectURL: vi.fn(),
    })
    const user = userEvent.setup()
    render(
      <DirectorProfilePage
        user={{
          id: 'director-1',
          email: 'director@university.edu',
          firstName: 'Ana',
          lastName: 'Directora',
          role: 'DIRECTOR',
        }}
        directorName="Ana Directora"
        onBack={vi.fn()}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Mi hoja de vida profesional',
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(
      screen.getByText('Liderazgo de proyectos académicos.'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Vista previa de certificado.pdf' }),
    )
    expect(
      await screen.findByTitle('Vista previa de certificado.pdf'),
    ).toHaveAttribute('src', 'blob:document-preview')
    expect(directorProfileApi.downloadDocument).toHaveBeenCalledWith(
      'document-1',
    )
  })
})
