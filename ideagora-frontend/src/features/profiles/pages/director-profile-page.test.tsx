import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import '@testing-library/jest-dom/vitest'
import { directorProfileApi } from '../api/director-profile-api'
import { DirectorProfilePage } from './director-profile-page'

vi.mock('../api/director-profile-api', () => ({
  directorProfileApi: {
    get: vi.fn(),
  },
}))

vi.mock('../../../shared/ui/user-layout', () => ({
  UserLayout: ({ children }: { children: ReactNode }) => children,
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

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

    await user.type(
      await screen.findByPlaceholderText('Escribe tu resumen profesional'),
      'Profesional con experiencia académica.',
    )
    await user.click(screen.getByRole('button', { name: 'Continuar' }))

    const specialization = await screen.findByLabelText(
      'Área de especialización 1',
    )
    await user.type(specialization, 'Investigación')

    expect(specialization).toHaveValue('Investigación')
  })
})
