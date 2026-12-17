import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  Download,
  FileText,
  Flag,
  Heart,
  LoaderCircle,
  UsersRound,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../api/projects-api'
import type {
  ProjectInteraction,
  PublicProjectDetail,
} from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { PublicLayout } from '../../../shared/ui/public-layout'
import { reportsApi } from '../../moderation/api/reports-api'
import type { ProjectReportReason } from '../../moderation/types/report-types'

interface PublicProjectPageProps {
  projectId: string
  onNavigate: (path: string) => void
  onRequireAuth: () => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
}

function supportsInteractions(user?: AuthenticatedUser | null): boolean {
  return user?.role === 'STUDENT' || user?.role === 'DIRECTOR'
}

function formatDate(value: string | null): string {
  if (!value) return 'Fecha no disponible'
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'long',
  }).format(new Date(value))
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const reportReasonLabels: Record<ProjectReportReason, string> = {
  SPAM: 'Spam o publicidad',
  INAPPROPRIATE: 'Contenido inapropiado',
  COPYRIGHT: 'Posible infracción de derechos',
  MISLEADING: 'Información engañosa',
  OTHER: 'Otro motivo',
}

export function PublicProjectPage({
  projectId,
  onNavigate,
  onRequireAuth,
  user,
  onLogout,
}: PublicProjectPageProps) {
  const [projectState, setProjectState] = useState<{
    projectId: string
    data: PublicProjectDetail | null
    error: string
  } | null>(null)
  const [interactionState, setInteractionState] = useState<{
    projectId: string
    userId: string
    value: ProjectInteraction
  } | null>(null)
  const [isDownloading, setIsDownloading] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState('')
  const [actionError, setActionError] = useState('')
  const [showReportForm, setShowReportForm] = useState(false)
  const [reportReason, setReportReason] =
    useState<ProjectReportReason>('INAPPROPRIATE')
  const [reportDetails, setReportDetails] = useState('')
  const [reportSuccess, setReportSuccess] = useState('')
  const canInteract = supportsInteractions(user)
  const isLoading = projectState?.projectId !== projectId
  const project =
    isLoading ? null : projectState?.data ?? null
  const errorMessage =
    isLoading ? '' : projectState?.error ?? ''
  const interaction =
    canInteract &&
    interactionState?.projectId === projectId &&
    interactionState.userId === user?.id
      ? interactionState.value
      : null

  useEffect(() => {
    let active = true
    void projectsApi
      .getPublic(projectId)
      .then((result) => {
        if (active) setProjectState({ projectId, data: result, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setProjectState({
            projectId,
            data: null,
            error: getApiErrorMessage(
              error,
              'No se pudo encontrar el proyecto solicitado.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId])

  useEffect(() => {
    if (!canInteract || !user) return

    let active = true
    void projectsApi
      .getInteraction(projectId)
      .then((result) => {
        if (active) {
          setInteractionState({
            projectId,
            userId: user.id,
            value: result,
          })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setActionError(
            getApiErrorMessage(
              error,
              'No se pudo cargar el estado de tus interacciones.',
            ),
          )
        }
      })
    return () => {
      active = false
    }
  }, [canInteract, projectId, user])

  const toggleInteraction = async (action: 'like' | 'favorite') => {
    if (!user) {
      onRequireAuth()
      return
    }
    if (!canInteract || !interaction) return

    setPendingAction(action)
    setActionError('')
    try {
      const next = await (action === 'like'
        ? projectsApi.setLike(projectId, !interaction.liked)
        : projectsApi.setFavorite(projectId, !interaction.favorited))
      setInteractionState({
        projectId,
        userId: user.id,
        value: next,
      })
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo guardar tu interacción.'),
      )
    } finally {
      setPendingAction('')
    }
  }

  const downloadFile = async (fileId: string, fileName: string) => {
    if (!user) {
      onRequireAuth()
      return
    }

    setIsDownloading(fileId)
    setActionError('')
    try {
      const file = await projectsApi.downloadPublicFile(projectId, fileId)
      const url = URL.createObjectURL(file)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = fileName
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo descargar el archivo.'),
      )
    } finally {
      setIsDownloading(null)
    }
  }

  const submitReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!user || !project) return

    setPendingAction('report')
    setActionError('')
    setReportSuccess('')
    try {
      const result = await reportsApi.report(
        project.id,
        reportReason,
        reportDetails,
      )
      setReportSuccess(result.message)
      setShowReportForm(false)
      setReportDetails('')
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo registrar la denuncia.'),
      )
    } finally {
      setPendingAction('')
    }
  }

  return (
    <PublicLayout
      currentPath="/explorar"
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <section className="project-detail page-container">
        <button
          className="button button-ghost project-back-button"
          type="button"
          onClick={() => onNavigate('/explorar')}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Volver a explorar
        </button>

        {isLoading ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={24} aria-hidden="true" />
            Cargando proyecto…
          </div>
        ) : errorMessage || !project ? (
          <div className="explore-empty-state" role="alert">
            <h1>Proyecto no disponible</h1>
            <p>
              {errorMessage ||
                'El proyecto no existe o todavía no está publicado.'}
            </p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/explorar')}
            >
              Volver al catálogo
            </button>
          </div>
        ) : (
          <>
            <header className="project-detail-header">
              <span className="project-career-chip">
                {project.careerName || project.facultyName || 'Proyecto académico'}
              </span>
              <h1>{project.title}</h1>
              <div className="project-detail-meta">
                <span>{project.universityName}</span>
                {project.campusName && <span>{project.campusName}</span>}
                <span>
                  <CalendarDays size={15} aria-hidden="true" />
                  Publicado {formatDate(project.publishedAt)}
                </span>
              </div>
              <div className="project-detail-actions">
                {canInteract && interaction && (
                  <>
                    <button
                      className={`button button-secondary project-detail-action${interaction.liked ? ' is-active' : ''}`}
                      type="button"
                      disabled={pendingAction !== ''}
                      aria-pressed={interaction.liked}
                      onClick={() => void toggleInteraction('like')}
                    >
                      <Heart size={17} aria-hidden="true" />
                      Me gusta · {interaction.likeCount}
                    </button>
                    <button
                      className={`button button-secondary project-detail-action${interaction.favorited ? ' is-active' : ''}`}
                      type="button"
                      disabled={pendingAction !== ''}
                      aria-pressed={interaction.favorited}
                      onClick={() => void toggleInteraction('favorite')}
                    >
                      <Bookmark size={17} aria-hidden="true" />
                      Guardar · {interaction.favoriteCount}
                    </button>
                  </>
                )}
                {!user && (
                  <>
                    <button
                      className="button button-secondary project-detail-action"
                      type="button"
                      onClick={onRequireAuth}
                    >
                      <Heart size={17} aria-hidden="true" />
                      Me gusta · {project.likeCount}
                    </button>
                    <button
                      className="button button-secondary project-detail-action"
                      type="button"
                      onClick={onRequireAuth}
                    >
                      <Bookmark size={17} aria-hidden="true" />
                      Guardar en favoritos
                    </button>
                  </>
                )}
                {project.owner.id !== user?.id && (
                  <button
                    className="button button-ghost project-detail-action"
                    type="button"
                    aria-expanded={showReportForm}
                    onClick={() => {
                      if (!user) {
                        onRequireAuth()
                        return
                      }
                      setShowReportForm((open) => !open)
                    }}
                  >
                    <Flag size={17} aria-hidden="true" />
                    Denunciar proyecto
                  </button>
                )}
              </div>
              {showReportForm && user && project.owner.id !== user.id && (
                <form
                  className="project-report-form"
                  onSubmit={submitReport}
                >
                  <label className="field">
                    <span className="field-label">Motivo</span>
                    <select
                      value={reportReason}
                      onChange={(event) =>
                        setReportReason(
                          event.target.value as ProjectReportReason,
                        )
                      }
                    >
                      {Object.entries(reportReasonLabels).map(
                        ([reason, label]) => (
                          <option key={reason} value={reason}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">
                      Detalles (opcional)
                    </span>
                    <textarea
                      rows={3}
                      maxLength={1000}
                      value={reportDetails}
                      onChange={(event) =>
                        setReportDetails(event.target.value)
                      }
                    />
                  </label>
                  <button
                    className="button button-danger"
                    type="submit"
                    disabled={pendingAction !== ''}
                  >
                    {pendingAction === 'report' ? (
                      <LoaderCircle
                        className="spin"
                        size={16}
                        aria-hidden="true"
                      />
                    ) : (
                      <Flag size={16} aria-hidden="true" />
                    )}
                    Enviar denuncia
                  </button>
                </form>
              )}
              {reportSuccess && (
                <p className="form-success" role="status">
                  {reportSuccess}
                </p>
              )}
            </header>

            <div className="project-detail-grid">
              <article className="project-detail-card project-description-card">
                <span className="section-eyebrow">Acerca del proyecto</span>
                <h2>Descripción</h2>
                <p className="project-detail-description">
                  {project.description}
                </p>
                {project.keywords.length > 0 && (
                  <div className="project-keywords">
                    {project.keywords.map((keyword) => (
                      <span className="project-keyword" key={keyword}>
                        {keyword}
                      </span>
                    ))}
                  </div>
                )}
              </article>

              <aside className="project-detail-card project-team-card">
                <span className="section-eyebrow">Equipo</span>
                <h2>
                  <UsersRound size={20} aria-hidden="true" />
                  Participantes
                </h2>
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
                          {member.role === 'OWNER'
                            ? 'Responsable del proyecto'
                            : 'Colaborador/a'}
                        </small>
                      </span>
                    </li>
                  ))}
                  {project.director && (
                    <li key={project.director.id}>
                      <span className="avatar" aria-hidden="true">
                        {project.director.firstName.charAt(0)}
                        {project.director.lastName.charAt(0)}
                      </span>
                      <span>
                        <strong>
                          {project.director.firstName}{' '}
                          {project.director.lastName}
                        </strong>
                        <small>Director/a</small>
                      </span>
                    </li>
                  )}
                </ul>
              </aside>

              <section className="project-detail-card project-files-card">
                <span className="section-eyebrow">Material del proyecto</span>
                <h2>Archivos disponibles</h2>
                {project.files.length === 0 ? (
                  <p>No hay archivos públicos disponibles.</p>
                ) : (
                  <ul className="project-file-list">
                    {project.files.map((file) => (
                      <li key={file.id}>
                        <span className="project-file-icon">
                          <FileText size={19} aria-hidden="true" />
                        </span>
                        <span className="project-file-copy">
                          <strong>{file.fileName}</strong>
                          <small>
                            {file.description || file.mimeType} ·{' '}
                            {formatSize(file.sizeBytes)}
                          </small>
                        </span>
                        <button
                          className="button button-secondary project-download-button"
                          type="button"
                          disabled={isDownloading === file.id}
                          onClick={() =>
                            void downloadFile(file.id, file.fileName)
                          }
                        >
                          {isDownloading === file.id ? (
                            <LoaderCircle
                              className="spin"
                              size={16}
                              aria-hidden="true"
                            />
                          ) : (
                            <Download size={16} aria-hidden="true" />
                          )}
                          Descargar
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {!user && project.files.length > 0 && (
                  <p className="field-hint">
                    Inicia sesión para descargar archivos del proyecto.
                  </p>
                )}
              </section>
            </div>
          </>
        )}
      </section>

      {actionError && (
        <NotificationModal
          errorMessage={actionError}
          onClose={() => setActionError('')}
        />
      )}
    </PublicLayout>
  )
}
