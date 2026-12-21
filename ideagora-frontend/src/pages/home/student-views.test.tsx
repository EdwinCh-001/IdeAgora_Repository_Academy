import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import type { AuthenticatedUser } from '../../entities/user'
import { projectsApi } from '../../features/projects'
import { projectsApi as recommendationsApi } from '../../features/projects/api/projects-api'
import type { ProjectSummary } from '../../features/projects'
import { FavoritesPage, MyProjectsPage } from '../projects'
import { PublicNavbar } from '../../widgets/layout'
import { ConfirmationProvider } from '../../shared/ui/confirmation-dialog'
import { ExplorePage } from './explore-page'

vi.mock('../../features/projects', async (importOriginal) => ({ ...(await importOriginal()),
  projectsApi: {
    getPublicFilters: vi.fn(),
    listPublic: vi.fn(),
    listMine: vi.fn(),
    listFavorites: vi.fn(),
    setFavorite: vi.fn(),
    publish: vi.fn(),
    hide: vi.fn(),
    remove: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    searchSemantic: vi.fn().mockResolvedValue([]),
    getRecommendations: vi.fn().mockResolvedValue({
      items: [],
      profileReady: true,
    }),
  },
}))

vi.mock('../../features/notifications', async (importOriginal) => ({ ...(await importOriginal()),
  notificationsApi: {
    list: vi.fn().mockResolvedValue({ items: [], unreadCount: 0 }),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
}))

vi.mock('../../features/projects/api/projects-api', async (importOriginal) => {
  const actual = await importOriginal<
    typeof import('../../features/projects/api/projects-api')
  >()
  return {
    ...actual,
    projectsApi: {
      ...actual.projectsApi,
      getRecommendations: vi.fn().mockResolvedValue({
        items: [],
        profileReady: true,
      }),
    },
  }
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const studentUser: AuthenticatedUser = {
  id: 'student-1',
  firstName: 'Ana',
  lastName: 'Pérez',
  email: 'ana@epn.edu.ec',
  role: 'STUDENT',
}

const directorUser: AuthenticatedUser = {
  id: 'director-1',
  firstName: 'Carlos',
  lastName: 'Gómez',
  email: 'carlos@epn.edu.ec',
  role: 'DIRECTOR',
}

const adminUser: AuthenticatedUser = {
  id: 'admin-1',
  firstName: 'Laura',
  lastName: 'Benítez',
  email: 'laura@epn.edu.ec',
  role: 'ADMIN_LOCAL',
}

function makeProject(overrides: Partial<ProjectSummary> = {}): ProjectSummary {
  return {
    id: 'proj-1',
    title: 'Plataforma de monitoreo ambiental',
    description: 'Descripción académica suficientemente extensa del proyecto.',
    keywords: ['ambiente', 'iot'],
    status: 'DRAFT',
    owner: {
      id: studentUser.id,
      firstName: studentUser.firstName,
      lastName: studentUser.lastName,
      email: studentUser.email,
    },
    directorId: null,
    director: null,
    memberCount: 1,
    fileCount: 0,
    likeCount: 0,
    favoriteCount: 0,
    viewCount: 0,
    universityId: 'uni-1',
    universityName: 'Escuela Politécnica Nacional',
    universityAcronym: 'EPN',
    campusName: null,
    facultyId: 'fac-1',
    facultyName: 'Sistemas',
    careerId: 'car-1',
    careerName: 'Ingeniería en Software',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-02T10:00:00.000Z',
    submittedAt: null,
    approvedAt: null,
    publishedAt: '2026-12-03T10:00:00.000Z',
    ...overrides,
  }
}

describe('student interface adjustments', () => {
  it('hides "Mi inicio" for students and directors, while keeping it for administrators', async () => {
    const user = userEvent.setup()

    const { rerender } = render(
      <PublicNavbar
        currentPath="/explorar"
        user={studentUser}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Mi inicio' }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Ana/i }))
    expect(
      screen.queryByRole('menuitem', { name: 'Mi inicio' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Explorar proyectos' }),
    ).toBeInTheDocument()

    rerender(
      <PublicNavbar
        currentPath="/explorar"
        user={directorUser}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      screen.queryByRole('button', { name: 'Mi inicio' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('menuitem', { name: 'Mi inicio' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: 'Hoja de vida' }),
    ).toBeInTheDocument()

    rerender(
      <PublicNavbar
        currentPath="/home"
        user={adminUser}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(screen.getByRole('button', { name: 'Mi inicio' })).toBeInTheDocument()
  })

  it('renders ExplorePage as a project table with pageSize=20, left-side working filters, and < 1 2 3 ... 15 > pagination', async () => {
    const user = userEvent.setup()
    vi.mocked(projectsApi.getPublicFilters).mockResolvedValue({
      universities: [{ id: 'uni-1', name: 'EPN' }],
      faculties: [{ id: 'fac-1', name: 'Sistemas', universityId: 'uni-1' }],
      careers: [{ id: 'car-1', name: 'Software', facultyId: 'fac-1' }],
    })
    vi.mocked(projectsApi.listPublic).mockResolvedValue({
      items: [
        makeProject({
          status: 'PUBLISHED',
          director: {
            id: directorUser.id,
            firstName: directorUser.firstName,
            lastName: directorUser.lastName,
            email: directorUser.email,
          },
          viewCount: 12,
          favoriteCount: 0,
          likeCount: 3,
        }),
      ],
      page: 1,
      pageSize: 20,
      total: 300,
      totalPages: 15,
    })

    render(
      <LazyMotion features={domAnimation}>
        <ExplorePage user={studentUser} onNavigate={vi.fn()} onLogout={vi.fn()} />
      </LazyMotion>,
    )

    await waitFor(() => {
      expect(projectsApi.listPublic).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 20 }),
        expect.any(AbortSignal),
      )
    })

    expect(
      await screen.findByText('Plataforma de monitoreo ambiental'),
    ).toBeInTheDocument()
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument()
    expect(screen.getByText('Carlos Gómez')).toBeInTheDocument()
    for (const column of [
      'Título',
      'Autor',
      'Director',
      'Año',
      'Institución',
      'Vistas',
      'Likes',
    ]) {
      expect(
        screen.getByRole('columnheader', { name: column }),
      ).toBeInTheDocument()
    }
    expect(
      screen.getByTitle('Escuela Politécnica Nacional'),
    ).toHaveTextContent('EPN')
    expect(screen.getByTitle('12 vistas')).toHaveTextContent('12')
    expect(screen.getByTitle('3 likes')).toHaveTextContent('3')
    expect(
      screen.queryByText(
        'Descripción académica suficientemente extensa del proyecto.',
      ),
    ).not.toBeInTheDocument()
    expect(screen.queryByText('ambiente')).not.toBeInTheDocument()

    const pagination = screen.getByRole('navigation', { name: 'Paginación' })
    expect(pagination).toHaveTextContent('1')
    expect(pagination).toHaveTextContent('2')
    expect(pagination).toHaveTextContent('3')
    expect(pagination).toHaveTextContent('...')
    expect(pagination).toHaveTextContent('15')

    await user.selectOptions(screen.getByLabelText('Universidad'), 'uni-1')
    await waitFor(() => {
      expect(projectsApi.listPublic).toHaveBeenLastCalledWith(
        expect.objectContaining({ universityId: 'uni-1', page: 1, pageSize: 20 }),
        expect.any(AbortSignal),
      )
    })

    await user.click(screen.getByRole('button', { name: '2' }))
    await waitFor(() => {
      expect(projectsApi.listPublic).toHaveBeenLastCalledWith(
        expect.objectContaining({ universityId: 'uni-1', page: 2, pageSize: 20 }),
        expect.any(AbortSignal),
      )
    })
  })

  it('uses semantic search and renders personalized project recommendations', async () => {
    const user = userEvent.setup()
    const semanticProject = makeProject({
      id: 'semantic-1',
      title: 'Energía solar comunitaria',
      status: 'PUBLISHED',
    })
    const recommendedProject = makeProject({
      id: 'recommended-1',
      title: 'Sensores para agricultura',
      status: 'PUBLISHED',
    })
    vi.mocked(projectsApi.getPublicFilters).mockResolvedValue({
      universities: [],
      faculties: [],
      careers: [],
    })
    vi.mocked(projectsApi.listPublic).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    })
    vi.mocked(projectsApi.searchSemantic).mockResolvedValue([
      { project: semanticProject, similarity: 0.82 },
    ])
    vi.mocked(recommendationsApi.getRecommendations).mockResolvedValue({
      items: [{ project: recommendedProject, similarity: 0.76 }],
      profileReady: true,
    })

    render(
      <LazyMotion features={domAnimation}>
        <ExplorePage user={studentUser} onNavigate={vi.fn()} />
      </LazyMotion>,
    )

    await user.type(
      screen.getByRole('searchbox', { name: 'Buscar proyectos' }),
      'energía renovable',
    )
    await user.click(
      screen.getByRole('button', { name: 'Búsqueda inteligente' }),
    )

    expect(
      await screen.findByRole('button', {
        name: 'Energía solar comunitaria',
      }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Recomendados para ti')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Sensores para agricultura/ }),
    ).toBeInTheDocument()
    expect(projectsApi.searchSemantic).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'energía renovable', limit: 20 }),
      expect.any(AbortSignal),
    )
  })

  it('opens workspace from title in MyProjectsPage without arrow or submit buttons, keeping only requested actions', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    vi.mocked(projectsApi.listMine).mockResolvedValue([
      makeProject({ id: 'p-draft', title: 'Proyecto Borrador', status: 'DRAFT' }),
      makeProject({ id: 'p-approved', title: 'Proyecto Aprobado', status: 'APPROVED' }),
      makeProject({ id: 'p-published', title: 'Proyecto Publicado', status: 'PUBLISHED' }),
      makeProject({
        id: 'p-hidden',
        title: 'Proyecto Oculto',
        status: 'HIDDEN',
        approvedAt: '2026-12-03T10:00:00.000Z',
      }),
    ])

    render(
      <ConfirmationProvider>
        <LazyMotion features={domAnimation}>
          <MyProjectsPage
            user={studentUser}
            onNavigate={onNavigate}
            onLogout={vi.fn()}
          />
        </LazyMotion>
      </ConfirmationProvider>,
    )

    const titleButton = await screen.findByRole('button', {
      name: 'Proyecto Borrador',
    })
    await user.click(titleButton)
    expect(onNavigate).toHaveBeenCalledWith('/mis-proyectos/p-draft')

    expect(
      screen.queryByRole('button', { name: /Abrir proyecto/i }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Enviar a revisión/i }),
    ).not.toBeInTheDocument()

    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Eliminar Proyecto Borrador' }),
    ).not.toBeInTheDocument()
    const deleteButton = screen.getByRole('button', {
      name: 'Eliminar Proyecto Oculto',
    })
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Ocultar' })).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Republicar' })).toBeInTheDocument()

    await user.click(deleteButton)
    expect(
      await screen.findByRole('alertdialog', { name: 'Eliminar proyecto' }),
    ).toHaveAttribute('aria-modal', 'true')
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(projectsApi.remove).not.toHaveBeenCalled()
  })

  it('opens project from title in FavoritesPage without arrow button and keeps only Quitar button', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    vi.mocked(projectsApi.listFavorites).mockResolvedValue([
      makeProject({
        id: 'fav-1',
        title: 'Proyecto Guardado',
        status: 'PUBLISHED',
      }),
    ])

    render(
      <LazyMotion features={domAnimation}>
        <FavoritesPage
          user={studentUser}
          onNavigate={onNavigate}
          onLogout={vi.fn()}
        />
      </LazyMotion>,
    )

    const titleButton = await screen.findByRole('button', {
      name: 'Proyecto Guardado',
    })
    await user.click(titleButton)
    expect(onNavigate).toHaveBeenCalledWith('/proyectos/fav-1')

    expect(
      screen.queryByRole('button', { name: /Ver proyecto/i }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quitar' })).toBeInTheDocument()
  })
})
