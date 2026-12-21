import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import '@testing-library/jest-dom/vitest'
import { projectsApi } from '../../features/projects'
import type { ProjectSummary } from '../../features/projects'
import { MyProjectsPage } from './my-projects-page'

vi.mock('../../features/projects', async (importOriginal) => ({ ...(await importOriginal()),
  projectsApi: {
    listMine: vi.fn(),
    remove: vi.fn(),
    hide: vi.fn(),
    publish: vi.fn(),
  },
}))

vi.mock('../../shared/ui/use-confirmation', () => ({
  useConfirmation: () => vi.fn().mockResolvedValue(true),
}))

vi.mock('../../widgets/layout', () => ({
  UserLayout: ({ children }: { children: ReactNode }) => children,
}))

const user = {
  id: 'student-1',
  email: 'ana@example.edu',
  firstName: 'Ana',
  lastName: 'Estudiante',
  role: 'STUDENT' as const,
}

function createProject(
  id: string,
  title: string,
  status: string,
  approvedAt: string | null = null,
): ProjectSummary {
  return {
    id,
    title,
    description: 'Descripción suficientemente extensa del proyecto académico.',
    keywords: ['Ciencia'],
    status,
    owner: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
    },
    directorId: null,
    director: null,
    memberCount: 1,
    fileCount: 0,
    likeCount: 0,
    favoriteCount: 0,
    viewCount: 0,
    universityId: 'university-1',
    universityName: 'Universidad',
    universityAcronym: null,
    campusName: null,
    facultyId: null,
    facultyName: null,
    careerId: null,
    careerName: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-02T10:00:00.000Z',
    submittedAt: null,
    approvedAt,
    publishedAt: null,
  }
}

function renderMyProjects() {
  return render(
    <MyProjectsPage user={user} onNavigate={vi.fn()} onLogout={vi.fn()} />,
  )
}

beforeEach(() => {
  vi.mocked(projectsApi.listMine).mockResolvedValue([
    createProject('draft-1', 'Borrador sin ocultar', 'DRAFT'),
    createProject('hidden-1', 'Proyecto archivado', 'HIDDEN'),
  ])
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('my projects', () => {
  it('keeps the project list visible behind the centered create modal', async () => {
    const userEvents = userEvent.setup()
    renderMyProjects()

    await screen.findByText('Borrador sin ocultar')
    await userEvents.click(
      screen.getByRole('button', { name: /Nuevo proyecto/ }),
    )

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mis proyectos' })).toBeVisible()
    expect(screen.getByText('Borrador sin ocultar')).toBeVisible()
    expect(
      screen.getByRole('textbox', { name: 'Título del proyecto' }),
    ).toHaveFocus()
  })

  it('requires hiding a project before it can be deleted', async () => {
    const userEvents = userEvent.setup()
    renderMyProjects()
    await screen.findByText('Borrador sin ocultar')

    expect(screen.getByRole('button', { name: 'Ocultar' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Eliminar Borrador sin ocultar' }),
    ).not.toBeInTheDocument()

    await userEvents.click(
      screen.getByRole('button', { name: 'Eliminar Proyecto archivado' }),
    )
    await waitFor(() => {
      expect(projectsApi.remove).toHaveBeenCalledWith('hidden-1')
    })
  })
})
