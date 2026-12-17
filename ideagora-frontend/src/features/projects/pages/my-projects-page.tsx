import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  FilePlus2,
  LoaderCircle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../api/projects-api'
import type {
  ProjectDataPayload,
  ProjectSummary,
} from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { UserLayout } from '../../../shared/ui/user-layout'

interface MyProjectsPageProps {
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

interface ProjectFormValues {
  title: string
  description: string
  keywords: string
}

const blankForm: ProjectFormValues = {
  title: '',
  description: '',
  keywords: '',
}

const statusLabels: Record<string, string> = {
  DRAFT: 'Borrador',
  IN_REVIEW: 'En revisión',
  CHANGES_REQUESTED: 'Requiere correcciones',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  PUBLISHED: 'Publicado',
  HIDDEN: 'Oculto',
}

function projectPayload(values: ProjectFormValues): ProjectDataPayload {
  const keywords = Array.from(
    new Set(
      values.keywords
        .split(',')
        .map((keyword) => keyword.trim())
        .filter(Boolean),
    ),
  )

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    keywords,
  }
}

function dateLabel(date: string): string {
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(
    new Date(date),
  )
}

export function MyProjectsPage({
  user,
  onNavigate,
  onLogout,
}: MyProjectsPageProps) {
  const [reloadVersion, setReloadVersion] = useState(0)
  const [listState, setListState] = useState<{
    version: number
    data: ProjectSummary[]
    error: string
  } | null>(null)
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [values, setValues] = useState<ProjectFormValues>(blankForm)
  const [isSaving, setIsSaving] = useState(false)
  const [pendingProject, setPendingProject] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const isLoading = listState?.version !== reloadVersion
  const projects =
    isLoading || !listState ? [] : listState.data
  const loadError =
    isLoading || !listState ? '' : listState.error
  useEffect(() => {
    let active = true
    void projectsApi
      .listMine()
      .then((data) => {
        if (active) setListState({ version: reloadVersion, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setListState({
            version: reloadVersion,
            data: [],
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar tus proyectos.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [reloadVersion])

  const startCreate = () => {
    setEditingId(null)
    setValues(blankForm)
    setMode('create')
    setActionError('')
    setSuccessMessage('')
  }

  const startEdit = (project: ProjectSummary) => {
    setEditingId(project.id)
    setValues({
      title: project.title,
      description: project.description,
      keywords: project.keywords.join(', '),
    })
    setMode('edit')
    setActionError('')
    setSuccessMessage('')
  }

  const cancelForm = () => {
    setMode('list')
    setEditingId(null)
    setValues(blankForm)
  }

  const saveProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setActionError('')
    setSuccessMessage('')
    setIsSaving(true)

    try {
      const payload = projectPayload(values)
      if (mode === 'edit' && editingId) {
        await projectsApi.update(editingId, payload)
        setSuccessMessage('Los cambios del proyecto se guardaron.')
      } else {
        await projectsApi.create(payload)
        setSuccessMessage('El borrador del proyecto se creó correctamente.')
      }
      cancelForm()
      setReloadVersion((version) => version + 1)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo guardar el proyecto.'),
      )
    } finally {
      setIsSaving(false)
    }
  }

  const performProjectAction = async (
    project: ProjectSummary,
    action: 'publish' | 'hide' | 'delete',
  ) => {
    if (
      action === 'delete' &&
      !window.confirm(`¿Eliminar el proyecto "${project.title}"?`)
    ) {
      return
    }

    setPendingProject(project.id)
    setActionError('')
    setSuccessMessage('')
    try {
      if (action === 'publish') {
        await projectsApi.publish(project.id)
      } else if (action === 'hide') {
        await projectsApi.hide(project.id)
      } else {
        await projectsApi.remove(project.id)
      }
      setSuccessMessage(
        action === 'delete'
          ? 'El proyecto se eliminó.'
          : 'El estado del proyecto se actualizó.',
      )
      setReloadVersion((version) => version + 1)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo actualizar el proyecto.'),
      )
    } finally {
      setPendingProject(null)
    }
  }

  const updateValue = (key: keyof ProjectFormValues, value: string) => {
    setValues((current) => ({
      ...current,
      [key]: value,
    }))
  }

  return (
    <UserLayout
      currentPath="/mis-proyectos"
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <section className="my-projects-page page-container">
        {mode === 'list' ? (
          <>
            <header className="projects-page-heading">
              <div>
                <span className="section-eyebrow">Tu espacio académico</span>
                <h1>Mis proyectos</h1>
                <p>
                  Consulta los proyectos que creaste y aquellos en los que
                  colaboras o supervisas.
                </p>
              </div>
              <button
                className="button button-primary"
                type="button"
                onClick={startCreate}
              >
                <Plus size={18} aria-hidden="true" />
                Nuevo proyecto
              </button>
            </header>

            {isLoading ? (
              <div className="project-detail-status" role="status">
                <LoaderCircle className="spin" size={22} aria-hidden="true" />
                Cargando tus proyectos…
              </div>
            ) : loadError ? (
              <div className="explore-empty-state" role="alert">
                <h2>No se pudieron cargar tus proyectos</h2>
                <p>{loadError}</p>
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => setReloadVersion((version) => version + 1)}
                >
                  Reintentar
                </button>
              </div>
            ) : projects.length === 0 ? (
              <div className="explore-empty-state">
                <span className="explore-empty-icon">
                  <FilePlus2 size={25} aria-hidden="true" />
                </span>
                <h2>Aún no tienes proyectos</h2>
                <p>
                  Crea un borrador o acepta una invitación para participar en
                  un proyecto.
                </p>
                <button
                  className="button button-primary"
                  type="button"
                  onClick={startCreate}
                >
                  Crear proyecto
                </button>
              </div>
            ) : (
              <div className="my-project-list">
                {projects.map((project) => {
                  const pending = pendingProject === project.id
                  const isOwner = project.owner.id === user.id
                  const editable =
                    isOwner &&
                    (project.status === 'DRAFT' ||
                      project.status === 'CHANGES_REQUESTED' ||
                      project.status === 'REJECTED')
                  return (
                    <article className="my-project-card" key={project.id}>
                      <div className="my-project-copy">
                        <div className="project-card-meta">
                          <span className="project-career-chip">
                            {project.careerName ||
                              project.facultyName ||
                              'Proyecto académico'}
                          </span>
                          <span
                            className={`project-status-badge is-${project.status.toLowerCase()}`}
                          >
                            {statusLabels[project.status] || project.status}
                          </span>
                        </div>
                        <h2>
                          <button
                            className="my-project-title-button"
                            type="button"
                            onClick={() =>
                              onNavigate(`/mis-proyectos/${project.id}`)
                            }
                          >
                            {project.title}
                          </button>
                        </h2>
                        <p>{project.description}</p>
                        <small>
                          {project.owner.id === user.id
                            ? 'Responsable'
                            : project.directorId === user.id
                              ? 'Director/a'
                              : 'Colaborador/a'}
                          {' · '}
                          {project.universityName} · Actualizado{' '}
                          {dateLabel(project.updatedAt)}
                        </small>
                      </div>
                      <div className="my-project-actions">
                        {editable && (
                          <button
                            className="button button-secondary"
                            type="button"
                            disabled={pending}
                            onClick={() => startEdit(project)}
                          >
                            <Pencil size={16} aria-hidden="true" />
                            Editar
                          </button>
                        )}
                        {isOwner && project.status === 'APPROVED' && (
                          <button
                            className="button button-primary"
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              void performProjectAction(project, 'publish')
                            }
                          >
                            Publicar
                          </button>
                        )}
                        {isOwner && project.status === 'PUBLISHED' && (
                          <button
                            className="button button-secondary"
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              void performProjectAction(project, 'hide')
                            }
                          >
                            Ocultar
                          </button>
                        )}
                        {isOwner && project.status === 'HIDDEN' && (
                          <button
                            className="button button-primary"
                            type="button"
                            disabled={pending}
                            onClick={() =>
                              void performProjectAction(project, 'publish')
                            }
                          >
                            Republicar
                          </button>
                        )}
                        {editable && (
                          <button
                            className="button button-danger"
                            type="button"
                            disabled={pending}
                            aria-label={`Eliminar ${project.title}`}
                            onClick={() =>
                              void performProjectAction(project, 'delete')
                            }
                          >
                            <Trash2 size={16} aria-hidden="true" />
                            Eliminar
                          </button>
                        )}
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        ) : (
          <>
            <button
              className="button button-ghost project-back-button"
              type="button"
              onClick={cancelForm}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              Volver a mis proyectos
            </button>
            <div className="project-form-card">
              <span className="section-eyebrow">
                {mode === 'edit' ? 'Editar borrador' : 'Nuevo borrador'}
              </span>
              <h1>
                {mode === 'edit'
                  ? 'Actualiza tu proyecto'
                  : 'Crea un proyecto'}
              </h1>
              <p>
                Guarda un borrador y envíalo a revisión cuando esté listo.
              </p>
              <p>
                La facultad y la carrera se asignan desde tu perfil académico.
              </p>
              <form className="project-form" onSubmit={saveProject}>
                <label className="form-field">
                  <span>Título del proyecto</span>
                  <input
                    required
                    minLength={5}
                    maxLength={200}
                    value={values.title}
                    onChange={(event) =>
                      updateValue('title', event.target.value)
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Descripción</span>
                  <textarea
                    required
                    minLength={30}
                    maxLength={5000}
                    rows={6}
                    value={values.description}
                    onChange={(event) =>
                      updateValue('description', event.target.value)
                    }
                  />
                </label>
                <label className="form-field">
                  <span>Palabras clave (separadas por comas)</span>
                  <input
                    maxLength={550}
                    placeholder="investigación, innovación, comunidad"
                    value={values.keywords}
                    onChange={(event) =>
                      updateValue('keywords', event.target.value)
                    }
                  />
                  <small>Hasta 10 palabras clave.</small>
                </label>
                <div className="project-form-actions">
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={cancelForm}
                  >
                    Cancelar
                  </button>
                  <button
                    className="button button-primary"
                    type="submit"
                    disabled={isSaving}
                  >
                    {isSaving && (
                      <LoaderCircle
                        className="spin"
                        size={16}
                        aria-hidden="true"
                      />
                    )}
                    Guardar borrador
                  </button>
                </div>
              </form>
            </div>
          </>
        )}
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
