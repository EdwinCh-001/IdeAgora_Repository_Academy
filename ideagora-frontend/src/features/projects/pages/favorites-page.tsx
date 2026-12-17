import { useEffect, useState } from 'react'
import { Bookmark, LoaderCircle, Trash2 } from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../api/projects-api'
import type { ProjectSummary } from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { UserLayout } from '../../../shared/ui/user-layout'

interface FavoritesPageProps {
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

export function FavoritesPage({
  user,
  onNavigate,
  onLogout,
}: FavoritesPageProps) {
  const [reloadVersion, setReloadVersion] = useState(0)
  const [result, setResult] = useState<{
    version: number
    projects: ProjectSummary[]
    error: string
  } | null>(null)
  const [pendingId, setPendingId] = useState('')
  const [actionError, setActionError] = useState('')
  const loading = result?.version !== reloadVersion
  const projects = loading ? [] : result?.projects ?? []
  const loadError = loading ? '' : result?.error ?? ''

  useEffect(() => {
    let active = true
    void projectsApi
      .listFavorites()
      .then((items) => {
        if (active) {
          setResult({ version: reloadVersion, projects: items, error: '' })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setResult({
            version: reloadVersion,
            projects: [],
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar tus proyectos guardados.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [reloadVersion])

  const removeFavorite = async (project: ProjectSummary) => {
    setPendingId(project.id)
    setActionError('')
    try {
      await projectsApi.setFavorite(project.id, false)
      setReloadVersion((version) => version + 1)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo quitar el proyecto de favoritos.'),
      )
    } finally {
      setPendingId('')
    }
  }

  return (
    <UserLayout
      currentPath="/favoritos"
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <section className="my-projects-page page-container">
        <header className="projects-page-heading">
          <div>
            <span className="section-eyebrow">Tu biblioteca</span>
            <h1>Favoritos</h1>
            <p>Proyectos que guardaste para volver a consultar.</p>
          </div>
        </header>

        {loading ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={22} aria-hidden="true" />
            Cargando favoritos…
          </div>
        ) : loadError ? (
          <div className="explore-empty-state" role="alert">
            <h2>No se pudieron cargar tus favoritos</h2>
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
              <Bookmark size={25} aria-hidden="true" />
            </span>
            <h2>Aún no guardaste proyectos</h2>
            <p>Explora el catálogo y guarda las ideas que quieras consultar.</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/explorar')}
            >
              Explorar proyectos
            </button>
          </div>
        ) : (
          <div className="my-project-list">
            {projects.map((project) => (
              <article className="my-project-card" key={project.id}>
                <div className="my-project-copy">
                  <div className="project-card-meta">
                    <span className="project-career-chip">
                      {project.careerName ||
                        project.facultyName ||
                        'Proyecto académico'}
                    </span>
                    <span className="project-university">
                      {project.universityName}
                    </span>
                  </div>
                  <h2>
                    <button
                      className="my-project-title-button"
                      type="button"
                      onClick={() => onNavigate(`/proyectos/${project.id}`)}
                    >
                      {project.title}
                    </button>
                  </h2>
                  <p>{project.description}</p>
                </div>
                <div className="my-project-actions">
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={pendingId === project.id}
                    onClick={() => void removeFavorite(project)}
                  >
                    {pendingId === project.id ? (
                      <LoaderCircle
                        className="spin"
                        size={16}
                        aria-hidden="true"
                      />
                    ) : (
                      <Trash2 size={16} aria-hidden="true" />
                    )}
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {actionError && (
        <NotificationModal
          errorMessage={actionError}
          onClose={() => setActionError('')}
        />
      )}
    </UserLayout>
  )
}
