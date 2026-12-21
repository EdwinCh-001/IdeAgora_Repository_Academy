import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import '@testing-library/jest-dom/vitest'
import { useProjectWorkspace } from '../../features/projects'
import type {
  ProjectDetail,
  ProjectFeedback,
  ProjectFile,
  ProjectReview,
} from '../../features/projects'
import { ProjectWorkspacePage } from './project-workspace-page'

vi.mock('../../features/projects', async (importOriginal) => ({ ...(await importOriginal()),
  projectsApi: {
    downloadPrivateFile: vi.fn(),
  },
  formatProjectDate: (value: string) => value,
  formatProjectFileSize: (bytes: number) => `${bytes} bytes`,
  useProjectWorkspace: vi.fn(),
}))
vi.mock('../../features/projects/api/projects-api', () => ({
  projectsApi: {
    downloadPrivateFile: vi.fn(),
  },
}))
vi.mock('../../widgets/layout', () => ({
  UserLayout: ({ children }: { children: ReactNode }) => children,
}))

const owner = {
  id: 'student-1',
  firstName: 'Ana',
  lastName: 'Estudiante',
  email: 'ana@example.edu',
}

const projectFile: ProjectFile = {
  id: 'file-1',
  groupId: 'group-1',
  projectId: 'project-1',
  fileName: 'propuesta.pdf',
  description: 'Propuesta del proyecto',
  mimeType: 'application/pdf',
  sizeBytes: 1024,
  version: 1,
  isCurrent: true,
  uploadedAt: '2026-01-01T10:00:00.000Z',
  uploadedBy: owner,
}

const project: ProjectDetail = {
  id: 'project-1',
  title: 'Proyecto de investigación',
  description: 'Descripción de prueba',
  keywords: ['Ciencia'],
  status: 'DRAFT',
  owner,
  directorId: null,
  director: null,
  memberCount: 1,
  fileCount: 1,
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
  updatedAt: '2026-01-01T10:00:00.000Z',
  submittedAt: null,
  approvedAt: null,
  publishedAt: null,
  members: [
    {
      id: 'member-1',
      userId: owner.id,
      role: 'OWNER',
      joinedAt: '2026-01-01T10:00:00.000Z',
      user: owner,
    },
  ],
  files: [projectFile],
  feedbackCount: 1,
  reviewCount: 1,
}

const feedback: ProjectFeedback[] = [
  {
    id: 'feedback-1',
    category: 'METHODOLOGY',
    body: 'Describe con más detalle la metodología.',
    createdAt: '2026-01-02T10:00:00.000Z',
    author: owner,
  },
]

const reviews: ProjectReview[] = [
  {
    id: 'review-1',
    decision: 'CHANGES_REQUESTED',
    comments: 'Actualiza la metodología antes de reenviar.',
    createdAt: '2026-01-03T10:00:00.000Z',
    reviewer: {
      id: 'director-1',
      firstName: 'Luis',
      lastName: 'Director',
      email: 'luis@example.edu',
    },
  },
]

const activity = [
  {
    id: 'event-1',
    action: 'PROJECT_CREATED',
    actorId: owner.id,
    actorName: `${owner.firstName} ${owner.lastName}`,
    createdAt: '2026-01-01T10:00:00.000Z',
  },
]

function createWorkspaceState() {
  return {
    activity,
    activityError: '',
    activityLoading: false,
    actionError: '',
    addFeedback: vi.fn(),
    cancelInvitation: vi.fn(),
    downloadFile: vi.fn(),
    feedback,
    feedbackBody: '',
    feedbackCategory: 'CONTENT' as const,
    feedbackError: '',
    fileDescription: '',
    fileInputVersion: 0,
    fileVersions: {},
    invitations: [],
    invitationError: '',
    invite: vi.fn().mockResolvedValue(true),
    inviteEmail: '',
    inviteRole: 'COLLABORATOR' as const,
    isLoading: false,
    isOwner: true,
    isWorking: false,
    openVersionsFor: null,
    project,
    projectError: '',
    canManageFiles: true,
    removeFile: vi.fn().mockResolvedValue(false),
    removeMember: vi.fn(),
    replaceFileVersion: vi.fn().mockResolvedValue(false),
    reviewComments: '',
    reviewDecision: 'APPROVED' as const,
    reviewError: '',
    reviews,
    runAction: vi.fn(),
    selectedFile: null,
    setActionError: vi.fn(),
    setFeedbackBody: vi.fn(),
    setFeedbackCategory: vi.fn(),
    setFileDescription: vi.fn(),
    setInviteEmail: vi.fn(),
    setInviteRole: vi.fn(),
    setReviewComments: vi.fn(),
    setReviewDecision: vi.fn(),
    setSelectedFile: vi.fn(),
    setSuccessMessage: vi.fn(),
    submitReview: vi.fn(),
    successMessage: '',
    toggleFileVersions: vi.fn(),
    uploadFile: vi.fn(),
  }
}

let workspaceState: ReturnType<typeof createWorkspaceState>

function renderWorkspace() {
  return render(
    <ProjectWorkspacePage
      projectId={project.id}
      user={{
        id: owner.id,
        email: owner.email,
        firstName: owner.firstName,
        lastName: owner.lastName,
        role: 'STUDENT',
      }}
      onNavigate={vi.fn()}
      onLogout={vi.fn()}
    />,
  )
}

beforeEach(() => {
  workspaceState = createWorkspaceState()
  vi.mocked(useProjectWorkspace).mockReturnValue(
    workspaceState as ReturnType<typeof useProjectWorkspace>,
  )
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('project workspace', () => {
  it('opens on the work dashboard with a project summary and review action', () => {
    renderWorkspace()

    const inviteButton = screen.getByRole('button', {
      name: 'Invitar colaborador',
    })
    const submitButton = screen.getByRole('button', { name: /Enviar a revisión/ })

    expect(screen.getByRole('button', { name: 'Trabajar' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(
      screen.getByRole('heading', { name: 'Archivos de trabajo' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Descripción de prueba')).toBeInTheDocument()
    expect(screen.queryByText('Flujo de trabajo')).not.toBeInTheDocument()
    expect(submitButton.closest('.project-workspace-header-actions')).toContainElement(
      inviteButton,
    )
    expect(
      screen.getByRole('button', { name: /Observaciones/ }),
    ).toBeInTheDocument()
  })

  it('places the publish action beside the collaborator invitation', () => {
    workspaceState.project = { ...project, status: 'APPROVED' }
    renderWorkspace()

    const publishButton = screen.getByRole('button', { name: 'Publicar' })
    const inviteButton = screen.getByRole('button', {
      name: 'Invitar colaborador',
    })

    expect(publishButton.closest('.project-workspace-header-actions')).toContainElement(
      inviteButton,
    )
    expect(screen.queryByText('Flujo de trabajo')).not.toBeInTheDocument()
  })

  it('previews a document when its row is selected', async () => {
    const { projectsApi: privateProjectsApi } = await import(
      '../../features/projects/api/projects-api'
    )
    vi.mocked(privateProjectsApi.downloadPrivateFile).mockResolvedValue(
      new Blob(['%PDF'], { type: 'application/pdf' }),
    )
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:project-document'),
      revokeObjectURL: vi.fn(),
    })
    const user = userEvent.setup()
    renderWorkspace()

    const previewPanel = screen.getByLabelText('Vista previa del documento')
    const workspaceLayout = previewPanel.parentElement
    const sidebar = workspaceLayout?.firstElementChild
    expect(workspaceLayout).toHaveClass('project-documents-layout')
    expect(sidebar).toHaveClass('project-workspace-sidebar')
    expect(sidebar).toContainElement(
      screen.getByText('Descripción de prueba'),
    )
    expect(sidebar).toContainElement(
      screen.getByRole('button', { name: /Observaciones/ }),
    )

    await user.click(
      await screen.findByRole('button', { name: 'Ver propuesta.pdf' }),
    )

    expect(
      await screen.findByTitle('Vista previa de propuesta.pdf'),
    ).toHaveAttribute('src', 'blob:project-document#view=FitH&zoom=125')
    expect(workspaceLayout?.lastElementChild).toBe(previewPanel)
    expect(privateProjectsApi.downloadPrivateFile).toHaveBeenCalledWith(
      'project-1',
      'file-1',
    )
  })

  it('opens the centered collaborator invitation modal and closes it after sending', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.click(
      screen.getByRole('button', { name: 'Invitar colaborador' }),
    )
    const dialog = screen.getByRole('dialog', {
      name: 'Invitar al proyecto',
    })
    fireEvent.submit(
      within(dialog)
        .getByRole('button', { name: 'Enviar invitación' })
        .closest('form')!,
    )

    expect(workspaceState.invite).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('lets a collaborator replace or remove a document from the work view', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.click(
      screen.getByRole('button', { name: 'Cambiar archivo propuesta.pdf' }),
    )
    expect(
      screen.getByRole('textbox', { name: 'Descripción del archivo' }),
    ).toHaveValue('Propuesta del proyecto')

    await user.click(
      screen.getByRole('button', { name: 'Eliminar archivo propuesta.pdf' }),
    )

    expect(
      workspaceState.removeFile,
    ).toHaveBeenCalledWith(projectFile.id, projectFile.fileName)
  })

  it('separates observations from the correction and review history', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.click(
      within(
        screen.getByRole('navigation', {
          name: 'Secciones del proyecto',
        }),
      ).getByRole('button', { name: /Actividad/ }),
    )
    await user.click(screen.getByRole('button', { name: /Observaciones/ }))
    expect(
      screen.getByText('Describe con más detalle la metodología.'),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: /Revisiones y correcciones/ }),
    )
    expect(
      screen.getByText('Actualiza la metodología antes de reenviar.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Requiere correcciones')).toBeInTheDocument()
  })

  it('shows historical contributions in insights', async () => {
    const user = userEvent.setup()
    renderWorkspace()

    await user.click(
      within(
        screen.getByRole('navigation', {
          name: 'Secciones del proyecto',
        }),
      ).getByRole('button', { name: 'Análisis' }),
    )

    expect(
      screen.getByRole('heading', { name: 'Análisis del proyecto' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Creó el proyecto')).toBeInTheDocument()
    expect(screen.getAllByText('Ana Estudiante').length).toBeGreaterThan(0)
  })
})
