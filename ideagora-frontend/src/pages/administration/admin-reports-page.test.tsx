import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { reportsApi } from '../../features/moderation'
import type { ProjectReport } from '../../features/moderation'
import { AdminReportsPage } from './admin-reports-page'

vi.mock('../../features/moderation', async (importOriginal) => ({ ...(await importOriginal()),
  reportsApi: {
    list: vi.fn(),
    moderate: vi.fn(),
  },
}))

vi.mock('../../features/notifications', async (importOriginal) => ({ ...(await importOriginal()),
  notificationsApi: {
    list: vi.fn().mockResolvedValue({ items: [], unreadCount: 0 }),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function makeReport(overrides: Partial<ProjectReport> = {}): ProjectReport {
  return {
    id: 'rep-1',
    projectId: 'proj-1',
    projectTitle: 'Sistema de riego automatizado',
    reason: 'INAPPROPRIATE',
    details: 'Contiene contenido fuera de contexto.',
    status: 'PENDING',
    resolution: null,
    createdAt: '2026-12-08T10:00:00.000Z',
    reviewedAt: null,
    reporter: {
      id: 'user-1',
      firstName: 'María',
      lastName: 'López',
      email: 'maria@epn.edu.ec',
    },
    reviewedBy: null,
    projectStatus: 'PUBLISHED',
    universityId: 'uni-1',
    universityName: 'EPN',
    ...overrides,
  }
}

describe('AdminReportsPage', () => {
  it('filters by status tabs and moderates a pending report simply', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    const pendingReport = makeReport()
    const hiddenReport = makeReport({
      id: 'rep-2',
      projectId: 'proj-2',
      projectTitle: 'Proyecto oculto previo',
      status: 'RESOLVED',
      projectStatus: 'HIDDEN',
      resolution: 'Ocultado previamente.',
    })

    vi.mocked(reportsApi.list)
      .mockResolvedValueOnce({
        items: [pendingReport, hiddenReport],
        pendingCount: 1,
      })
      .mockResolvedValueOnce({
        items: [
          {
            ...pendingReport,
            status: 'DISMISSED',
            resolution: 'Sin infracción detectada',
          },
          hiddenReport,
        ],
        pendingCount: 0,
      })

    vi.mocked(reportsApi.moderate).mockResolvedValue({
      ...pendingReport,
      status: 'DISMISSED',
      resolution: 'Sin infracción detectada',
    })

    render(
      <LazyMotion features={domAnimation}>
        <AdminReportsPage
          role="ADMIN_LOCAL"
          userName="Admin Local"
          onNavigate={onNavigate}
          onLogout={vi.fn()}
        />
      </LazyMotion>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Sistema de riego automatizado',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('button', { name: 'Ocultar proyecto' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Descartar denuncia' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Escalar a global' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Ver proyecto/i }))
    expect(onNavigate).toHaveBeenCalledWith('/proyectos/proj-1')

    await user.type(
      screen.getByLabelText('Observación o resolución (opcional)'),
      'Sin infracción detectada',
    )
    await user.click(screen.getByRole('button', { name: 'Descartar denuncia' }))

    await waitFor(() => {
      expect(reportsApi.moderate).toHaveBeenCalledWith(
        'rep-1',
        'DISMISS',
        'Sin infracción detectada',
      )
    })

    expect(await screen.findByText(/acción aplicada/i)).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Resueltas/i }))
    expect(
      await screen.findByRole('heading', { name: 'Proyecto oculto previo' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Restaurar proyecto' }),
    ).toBeInTheDocument()
  })

  it('hides escalate action for ADMIN_GLOBAL', async () => {
    vi.mocked(reportsApi.list).mockResolvedValue({
      items: [makeReport()],
      pendingCount: 1,
    })

    render(
      <LazyMotion features={domAnimation}>
        <AdminReportsPage
          role="ADMIN_GLOBAL"
          userName="Admin Global"
          onNavigate={vi.fn()}
          onLogout={vi.fn()}
        />
      </LazyMotion>,
    )

    expect(
      await screen.findByRole('button', { name: 'Ocultar proyecto' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Escalar a global' }),
    ).not.toBeInTheDocument()
  })
})
