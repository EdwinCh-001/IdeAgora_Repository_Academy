import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Download,
  FilePlus2,
  FileText,
  History,
  LoaderCircle,
  Send,
  UserPlus,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../api/projects-api'
import type {
  ProjectDetail,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectInvitation,
  ProjectFile,
  ProjectReview,
} from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { UserLayout } from '../../../shared/ui/user-layout'

interface ProjectWorkspacePageProps {
  projectId: string
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

interface Resource<T> {
  key: string
  data: T
  error: string
}

const feedbackCategories: Array<{
  value: ProjectFeedbackCategory
  label: string
}> = [
  { value: 'DOCUMENTATION', label: 'Documentación' },
  { value: 'CONTENT', label: 'Contenido' },
  { value: 'METHODOLOGY', label: 'Metodología' },
  { value: 'RESULTS', label: 'Resultados' },
  { value: 'TECHNICAL', label: 'Técnico' },
]

const reviewLabels: Record<ProjectReview['decision'], string> = {
  APPROVED: 'Aprobado',
  CHANGES_REQUESTED: 'Requiere correcciones',
  REJECTED: 'Rechazado',
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ProjectWorkspacePage({
  projectId,
  user,
  onNavigate,
  onLogout,
}: ProjectWorkspacePageProps) {
  const [reloadVersion, setReloadVersion] = useState(0)
  const requestKey = `${projectId}:${reloadVersion}`
  const [projectState, setProjectState] =
    useState<Resource<ProjectDetail | null> | null>(null)
  const [invitationState, setInvitationState] =
    useState<Resource<ProjectInvitation[]> | null>(null)
  const [feedbackState, setFeedbackState] =
    useState<Resource<ProjectFeedback[]> | null>(null)
  const [reviewState, setReviewState] =
    useState<Resource<ProjectReview[]> | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'COLLABORATOR' | 'DIRECTOR'>(
    'COLLABORATOR',
  )
  const [feedbackCategory, setFeedbackCategory] =
    useState<ProjectFeedbackCategory>('CONTENT')
  const [feedbackBody, setFeedbackBody] = useState('')
  const [reviewDecision, setReviewDecision] =
    useState<ProjectReview['decision']>('APPROVED')
  const [reviewComments, setReviewComments] = useState('')
  const [fileDescription, setFileDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileInputVersion, setFileInputVersion] = useState(0)
  const [openVersionsFor, setOpenVersionsFor] = useState<string | null>(null)
  const [fileVersions, setFileVersions] = useState<
    Record<string, { items: ProjectFile[]; error: string }>
  >({})
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const isLoading = projectState?.key !== requestKey
  const project = isLoading ? null : projectState?.data ?? null
  const projectError = isLoading ? '' : projectState?.error ?? ''
  const isOwner = project?.owner.id === user.id
  const invitations =
    isOwner && invitationState?.key === requestKey ? invitationState.data : []
  const invitationError =
    isOwner && invitationState?.key === requestKey ? invitationState.error : ''
  const feedback =
    feedbackState?.key === requestKey ? feedbackState.data : []
  const feedbackError =
    feedbackState?.key === requestKey ? feedbackState.error : ''
  const reviews = reviewState?.key === requestKey ? reviewState.data : []
  const reviewError =
    reviewState?.key === requestKey ? reviewState.error : ''

  useEffect(() => {
    let active = true
    void projectsApi
      .getMine(projectId)
      .then((data) => {
        if (active) setProjectState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setProjectState({
            key: requestKey,
            data: null,
            error: getApiErrorMessage(
              error,
              'No se pudo cargar el espacio del proyecto.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  useEffect(() => {
    if (!project || project.owner.id !== user.id) return

    let active = true
    void projectsApi
      .listProjectInvitations(projectId)
      .then((data) => {
        if (active) setInvitationState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setInvitationState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar las invitaciones.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [project, projectId, requestKey, user.id])

  useEffect(() => {
    let active = true
    void projectsApi
      .listFeedback(projectId)
      .then((data) => {
        if (active) setFeedbackState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setFeedbackState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(error, 'No se pudo cargar la retroalimentación.'),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  useEffect(() => {
    let active = true
    void projectsApi
      .listReviews(projectId)
      .then((data) => {
        if (active) setReviewState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setReviewState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(error, 'No se pudo cargar la revisión.'),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  const runAction = async (
    action: () => Promise<unknown>,
    message: string,
  ): Promise<boolean> => {
    setIsWorking(true)
    setActionError('')
    setSuccessMessage('')
    try {
      await action()
      setSuccessMessage(message)
      setReloadVersion((version) => version + 1)
      return true
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo completar la acción.'),
      )
      return false
    } finally {
      setIsWorking(false)
    }
  }

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const sent = await runAction(
      () => projectsApi.invite(projectId, inviteEmail, inviteRole),
      'La invitación se envió correctamente.',
    )
    if (sent) setInviteEmail('')
  }

  const addFeedback = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const added = await runAction(
      () =>
        projectsApi.addFeedback(
          projectId,
          feedbackCategory,
          feedbackBody.trim(),
        ),
      'La retroalimentación se agregó al proyecto.',
    )
    if (added) setFeedbackBody('')
  }

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const submitted = await runAction(
      () =>
        projectsApi.submitReview(
          projectId,
          reviewDecision,
          reviewComments.trim(),
        ),
      'La decisión de revisión se registró.',
    )
    if (submitted) setReviewComments('')
  }

  const uploadFile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedFile) {
      setActionError('Selecciona un archivo antes de cargarlo.')
      return
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setActionError('El archivo no puede superar los 10 MB.')
      return
    }
    const uploaded = await runAction(
      () =>
        projectsApi.uploadFile(
          projectId,
          selectedFile,
          fileDescription,
        ),
      'El archivo se cargó al proyecto.',
    )
    if (uploaded) {
      setSelectedFile(null)
      setFileDescription('')
      setFileInputVersion((version) => version + 1)
    }
  }

  const downloadFile = async (fileId: string, fileName: string) => {
    setIsWorking(true)
    setActionError('')
    try {
      const file = await projectsApi.downloadPrivateFile(projectId, fileId)
      downloadBlob(file, fileName)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo descargar el archivo.'),
      )
    } finally {
      setIsWorking(false)
    }
  }

  const toggleFileVersions = async (fileId: string) => {
    if (openVersionsFor === fileId) {
      setOpenVersionsFor(null)
      return
    }
    setOpenVersionsFor(fileId)
    if (fileVersions[fileId]) return

    try {
      const versions = await projectsApi.listFileVersions(projectId, fileId)
      setFileVersions((current) => ({
        ...current,
        [fileId]: { items: versions, error: '' },
      }))
    } catch (error) {
      setFileVersions((current) => ({
        ...current,
        [fileId]: {
          items: [],
          error: getApiErrorMessage(
            error,
            'No se pudo cargar el historial de versiones.',
          ),
        },
      }))
    }
  }

  const cancelInvitation = async (invitationId: string) => {
    await runAction(
      () => projectsApi.cancelInvitation(projectId, invitationId),
      'La invitación pendiente se canceló.',
    )
  }

  const removeMember = async (memberId: string) => {
    if (!window.confirm('¿Quitar a esta persona del proyecto?')) return
    await runAction(
      () => projectsApi.removeMember(projectId, memberId),
      'Se actualizó el equipo del proyecto.',
    )
  }

  if (isLoading) {
    return (
      <UserLayout
        currentPath="/mis-proyectos"
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <div className="project-detail-status" role="status">
          <LoaderCircle className="spin" size={22} aria-hidden="true" />
          Cargando espacio del proyecto…
        </div>
      </UserLayout>
    )
  }

  if (projectError || !project) {
    return (
      <UserLayout
        currentPath="/mis-proyectos"
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <section className="my-projects-page page-container">
          <div className="explore-empty-state" role="alert">
            <h1>Proyecto no disponible</h1>
            <p>
              {projectError ||
                'No tienes acceso a este proyecto o ya no existe.'}
            </p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/mis-proyectos')}
            >
              Volver a mis proyectos
            </button>
          </div>
        </section>
      </UserLayout>
    )
  }

  const isAssignedDirector = project.directorId === user.id

  return (
    <UserLayout
      currentPath="/mis-proyectos"
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <section className="project-workspace page-container">
        <button
          className="button button-ghost project-back-button"
          type="button"
          onClick={() => onNavigate('/mis-proyectos')}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Volver a mis proyectos
        </button>

        <header className="project-workspace-header">
          <div>
            <span className="project-status-badge">
              {{
                DRAFT: 'Borrador',
                IN_REVIEW: 'En revisión',
                CHANGES_REQUESTED: 'Requiere correcciones',
                APPROVED: 'Aprobado',
                REJECTED: 'Rechazado',
                PUBLISHED: 'Publicado',
                HIDDEN: 'Oculto',
              }[project.status] ?? project.status}
            </span>
            <h1>{project.title}</h1>
            <p>
              {project.universityName}
              {project.careerName ? ` · ${project.careerName}` : ''}
            </p>
          </div>
          <div className="project-workspace-header-actions">
            {isOwner &&
              (project.status === 'DRAFT' ||
                project.status === 'CHANGES_REQUESTED') && (
                <button
                  className="button button-primary"
                  type="button"
                  disabled={isWorking}
                  onClick={() =>
                    void runAction(
                      () => projectsApi.submit(projectId),
                      'El proyecto se envió a revisión.',
                    )
                  }
                >
                  <Send size={16} aria-hidden="true" />
                  Enviar a revisión
                </button>
              )}
            {isOwner && project.status === 'APPROVED' && (
              <button
                className="button button-primary"
                type="button"
                disabled={isWorking}
                onClick={() =>
                  void runAction(
                    () => projectsApi.publish(projectId),
                    'El proyecto se publicó.',
                  )
                }
              >
                Publicar
              </button>
            )}
            {isOwner && project.status === 'PUBLISHED' && (
              <button
                className="button button-secondary"
                type="button"
                disabled={isWorking}
                onClick={() =>
                  void runAction(
                    () => projectsApi.hide(projectId),
                    'El proyecto se ocultó del catálogo.',
                  )
                }
              >
                Ocultar
              </button>
            )}
          </div>
        </header>

        <div className="project-workspace-grid">
          <section className="project-detail-card">
            <span className="section-eyebrow">Descripción</span>
            <p className="project-detail-description">{project.description}</p>
            <div className="project-keywords">
              {project.keywords.map((keyword) => (
                <span className="project-keyword" key={keyword}>
                  {keyword}
                </span>
              ))}
            </div>
          </section>

          <section className="project-detail-card">
            <span className="section-eyebrow">Equipo</span>
            <h2>Participantes</h2>
            <ul className="project-people-list">
              {project.members.map((member) => (
                <li key={member.id}>
                  <span className="avatar" aria-hidden="true">
                    {member.user.firstName.charAt(0)}
                    {member.user.lastName.charAt(0)}
                  </span>
                  <span>
                    <strong>
                      {member.user.firstName} {member.user.lastName}
                    </strong>
                    <small>
                      {member.role === 'OWNER' ? 'Responsable' : 'Colaborador/a'}
                    </small>
                  </span>
                  {isOwner && member.userId !== user.id && (
                    <button
                      className="text-link"
                      type="button"
                      disabled={isWorking}
                      onClick={() => void removeMember(member.id)}
                    >
                      Quitar
                    </button>
                  )}
                </li>
              ))}
              {project.director && (
                <li>
                  <span className="avatar" aria-hidden="true">
                    {project.director.firstName.charAt(0)}
                    {project.director.lastName.charAt(0)}
                  </span>
                  <span>
                    <strong>
                      {project.director.firstName} {project.director.lastName}
                    </strong>
                    <small>Director/a</small>
                  </span>
                </li>
              )}
            </ul>

            {isOwner && (
              <form className="project-inline-form" onSubmit={invite}>
                <label className="form-field">
                  <span>Invitar por correo</span>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(event) => setInviteEmail(event.target.value)}
                    placeholder="persona@universidad.edu.ec"
                  />
                </label>
                <label className="form-field">
                  <span>Rol</span>
                  <select
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(
                        event.target.value as 'COLLABORATOR' | 'DIRECTOR',
                      )
                    }
                  >
                    <option value="COLLABORATOR">Colaborador/a</option>
                    <option value="DIRECTOR">Director/a</option>
                  </select>
                </label>
                <button
                  className="button button-secondary"
                  type="submit"
                  disabled={isWorking}
                >
                  <UserPlus size={16} aria-hidden="true" />
                  Enviar invitación
                </button>
              </form>
            )}

            {invitationError ? (
              <p className="form-error" role="alert">{invitationError}</p>
            ) : invitations.filter((invitation) => invitation.status === 'PENDING')
                .length > 0 ? (
              <div className="project-pending-invitations">
                <strong>Invitaciones pendientes</strong>
                {invitations
                  .filter((invitation) => invitation.status === 'PENDING')
                  .map((invitation) => (
                    <div key={invitation.id}>
                      <span>
                        {invitation.invitedUser.firstName}{' '}
                        {invitation.invitedUser.lastName} ·{' '}
                        {invitation.role === 'DIRECTOR'
                          ? 'Director/a'
                          : 'Colaborador/a'}
                      </span>
                      {isOwner && (
                        <button
                          className="text-link"
                          type="button"
                          disabled={isWorking}
                          onClick={() =>
                            void cancelInvitation(invitation.id)
                          }
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            ) : null}
          </section>

          <section className="project-detail-card">
            <span className="section-eyebrow">Documentación</span>
            <h2>Archivos</h2>
            {project.files.length === 0 ? (
              <p>Aún no hay archivos asociados.</p>
            ) : (
              <ul className="project-file-list">
                {project.files.map((file) => (
                  <li key={file.id}>
                    <span className="project-file-icon">
                      <FileText size={18} aria-hidden="true" />
                    </span>
                    <span className="project-file-copy">
                      <strong>{file.fileName}</strong>
                      <small>
                        Versión {file.version} · {formatSize(file.sizeBytes)}
                      </small>
                    </span>
                    <button
                      className="project-icon-action"
                      type="button"
                      disabled={isWorking}
                      aria-label={`Descargar ${file.fileName}`}
                      onClick={() =>
                        void downloadFile(file.id, file.fileName)
                      }
                    >
                      <Download size={17} aria-hidden="true" />
                    </button>
                    <button
                      className="project-icon-action"
                      type="button"
                      aria-label={`Ver historial de ${file.fileName}`}
                      aria-expanded={openVersionsFor === file.id}
                      onClick={() => void toggleFileVersions(file.id)}
                    >
                      <History size={17} aria-hidden="true" />
                    </button>
                    {openVersionsFor === file.id && (
                      <div className="project-file-version-history">
                        <strong>Historial de versiones</strong>
                        {fileVersions[file.id]?.error ? (
                          <p className="form-error" role="alert">
                            {fileVersions[file.id].error}
                          </p>
                        ) : fileVersions[file.id] ? (
                          <ul>
                            {fileVersions[file.id].items.map((version) => (
                              <li key={version.id}>
                                <span>
                                  Versión {version.version} ·{' '}
                                  {formatDate(version.uploadedAt)} ·{' '}
                                  {formatSize(version.sizeBytes)}
                                </span>
                                <button
                                  className="text-link"
                                  type="button"
                                  disabled={isWorking}
                                  onClick={() =>
                                    void downloadFile(
                                      version.id,
                                      version.fileName,
                                    )
                                  }
                                >
                                  Descargar
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p role="status">Cargando versiones…</p>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isOwner && (
              <form className="project-inline-form" onSubmit={uploadFile}>
                <label className="form-field">
                  <span>Agregar archivo (máximo 10 MB)</span>
                  <input
                    key={fileInputVersion}
                    type="file"
                    accept=".pdf,.docx,.zip,.jpg,.jpeg,.png"
                    required
                    onChange={(event) =>
                      setSelectedFile(event.target.files?.[0] ?? null)
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Descripción (opcional)</span>
                  <input
                    maxLength={300}
                    value={fileDescription}
                    onChange={(event) =>
                      setFileDescription(event.target.value)
                    }
                  />
                </label>
                <button
                  className="button button-secondary"
                  type="submit"
                  disabled={isWorking}
                >
                  <FilePlus2 size={16} aria-hidden="true" />
                  Cargar archivo
                </button>
              </form>
            )}
          </section>

          <section className="project-detail-card">
            <span className="section-eyebrow">Conversación del equipo</span>
            <h2>Retroalimentación</h2>
            {feedbackError ? (
              <p className="form-error" role="alert">{feedbackError}</p>
            ) : feedback.length === 0 ? (
              <p>Aún no hay observaciones.</p>
            ) : (
              <ul className="project-feedback-list">
                {feedback.map((entry) => (
                  <li key={entry.id}>
                    <div>
                      <strong>
                        {entry.author.firstName} {entry.author.lastName}
                      </strong>
                      <span>
                        {feedbackCategories.find(
                          (category) => category.value === entry.category,
                        )?.label ?? entry.category}
                        {' · '}
                        {formatDate(entry.createdAt)}
                      </span>
                    </div>
                    <p>{entry.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="project-inline-form"
              onSubmit={addFeedback}
            >
              <label className="form-field">
                <span>Tipo</span>
                <select
                  value={feedbackCategory}
                  onChange={(event) =>
                    setFeedbackCategory(
                      event.target.value as ProjectFeedbackCategory,
                    )
                  }
                >
                  {feedbackCategories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Observación</span>
                <textarea
                  required
                  minLength={5}
                  maxLength={2000}
                  rows={3}
                  value={feedbackBody}
                  onChange={(event) => setFeedbackBody(event.target.value)}
                />
              </label>
              <button
                className="button button-secondary"
                type="submit"
                disabled={isWorking}
              >
                <Send size={16} aria-hidden="true" />
                Agregar observación
              </button>
            </form>
          </section>

          <section className="project-detail-card">
            <span className="section-eyebrow">Validación académica</span>
            <h2>Revisión</h2>
            {reviewError ? (
              <p className="form-error" role="alert">{reviewError}</p>
            ) : reviews.length === 0 ? (
              <p>Aún no hay decisiones de revisión.</p>
            ) : (
              <ul className="project-feedback-list">
                {reviews.map((review) => (
                  <li key={review.id}>
                    <div>
                      <strong>{reviewLabels[review.decision]}</strong>
                      <span>
                        {review.reviewer.firstName} {review.reviewer.lastName}
                        {' · '}
                        {formatDate(review.createdAt)}
                      </span>
                    </div>
                    {review.comments && <p>{review.comments}</p>}
                  </li>
                ))}
              </ul>
            )}
            {user.role === 'DIRECTOR' &&
              isAssignedDirector &&
              project.status === 'IN_REVIEW' && (
              <form
                className="project-inline-form"
                onSubmit={submitReview}
              >
                <label className="form-field">
                  <span>Decisión</span>
                  <select
                    value={reviewDecision}
                    onChange={(event) =>
                      setReviewDecision(
                        event.target.value as ProjectReview['decision'],
                      )
                    }
                  >
                    <option value="APPROVED">Aprobado</option>
                    <option value="CHANGES_REQUESTED">
                      Requiere correcciones
                    </option>
                    <option value="REJECTED">Rechazado</option>
                  </select>
                </label>
                <label className="form-field">
                  <span>Observaciones (mínimo 5 caracteres)</span>
                  <textarea
                    minLength={5}
                    maxLength={2000}
                    rows={3}
                    value={reviewComments}
                    onChange={(event) =>
                      setReviewComments(event.target.value)
                    }
                  />
                </label>
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={isWorking}
                >
                  Registrar decisión
                </button>
              </form>
            )}
            {user.role === 'DIRECTOR' &&
              isAssignedDirector &&
              project.status !== 'IN_REVIEW' && (
                <p>El proyecto no está pendiente de revisión.</p>
              )}
          </section>
        </div>
      </section>

      {(actionError || successMessage) && (
        <NotificationModal
          errorMessage={actionError}
          successMessage={successMessage}
          onClose={() => {
            setActionError('')
            setSuccessMessage('')
          }}
        />
      )}
    </UserLayout>
  )
}
