import { useEffect, useState } from 'react'
import {
  BookOpen,
  Building2,
  Download,
  Eye,
  GraduationCap,
  Heart,
  LoaderCircle,
  RefreshCw,
  Star,
  Tags,
  UsersRound,
} from 'lucide-react'
import type { AdminWorkspaceRole } from '../../../shared/ui/admin-workspace'
import { AdminWorkspace } from '../../../shared/ui/admin-workspace'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { analyticsApi } from '../api/analytics-api'
import type {
  AnalyticsOverview,
  AnalyticsStatusCount,
} from '../types/analytics-types'

interface AdminDashboardPageProps {
  role: AdminWorkspaceRole
  userName: string
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

const projectStatusLabels: Record<string, string> = {
  DRAFT: 'Borrador',
  IN_REVIEW: 'En revisión',
  CHANGES_REQUESTED: 'Requiere correcciones',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  PUBLISHED: 'Publicado',
  HIDDEN: 'Oculto',
}

function countStatus(
  statuses: AnalyticsStatusCount[],
  status: string,
): number {
  return statuses.find((item) => item.status === status)?.count ?? 0
}

export function AdminDashboardPage({
  role,
  userName,
  onNavigate,
  onLogout,
}: AdminDashboardPageProps) {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [reloadVersion, setReloadVersion] = useState(0)

  useEffect(() => {
    let active = true
    void analyticsApi
      .getOverview()
      .then((result) => {
        if (active) setOverview(result)
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'No se pudieron cargar los indicadores.',
            ),
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadVersion])

  const refresh = () => {
    setIsLoading(true)
    setErrorMessage('')
    setReloadVersion((version) => version + 1)
  }

  const publishedCount = overview
    ? countStatus(overview.projects.byStatus, 'PUBLISHED')
    : 0
  const maxStatusCount = overview
    ? Math.max(
        1,
        ...overview.projects.byStatus.map((item) => item.count),
      )
    : 1
  const scopeLabel = overview
    ? overview.scope.type === 'GLOBAL'
      ? 'Vista global de IdeAgora'
      : [overview.scope.universityName, overview.scope.campusName]
          .filter(Boolean)
          .join(' · ')
    : ''

  return (
    <AdminWorkspace
      role={role}
      roleLabel={
        role === 'ADMIN_GLOBAL'
          ? 'Administrador global'
          : 'Administrador local'
      }
      activeSection="dashboard"
      userName={userName}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <main className="admin-dashboard">
        <header className="university-admin-header">
          <div>
            <p className="eyebrow">Analítica institucional</p>
            <h1>Panel de indicadores</h1>
            <p>
              {scopeLabel ||
                'Consulta el pulso de la comunidad académica y de los proyectos.'}
            </p>
          </div>
          
        </header>

        <div className='update-page'>
          <h1></h1>
          <button
            className="button button-secondary"
            type="button"
            disabled={isLoading}
            onClick={refresh}
          >
            {isLoading ? (
              <LoaderCircle className="spin" size={16} aria-hidden="true" />
            ) : (
              <RefreshCw size={16} aria-hidden="true" />
            )}
            Actualizar
          </button>
        </div>

        

        {isLoading && !overview ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={22} aria-hidden="true" />
            Calculando indicadores…
          </div>
        ) : errorMessage || !overview ? (
          <div className="explore-empty-state" role="alert">
            <h2>No se pudieron cargar los indicadores</h2>
            <p>{errorMessage || 'Inténtalo de nuevo en unos minutos.'}</p>
            <button
              className="button button-primary"
              type="button"
              onClick={refresh}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            <section className="metric-grid" aria-label="Indicadores generales">
              <article className="metric-card">
                <span className="metric-icon is-brand">
                  <UsersRound size={20} aria-hidden="true" />
                </span>
                <span className="metric-label">Usuarios registrados</span>
                <strong>{overview.users.total}</strong>
                <small>{overview.users.active} cuentas activas</small>
              </article>
              <article className="metric-card">
                <span className="metric-icon is-success">
                  <GraduationCap size={20} aria-hidden="true" />
                </span>
                <span className="metric-label">Cuentas pendientes</span>
                <strong>{overview.users.pending}</strong>
                <small>{overview.users.suspended} suspendidas</small>
              </article>
              <article className="metric-card">
                <span className="metric-icon is-blue">
                  <BookOpen size={20} aria-hidden="true" />
                </span>
                <span className="metric-label">Proyectos totales</span>
                <strong>{overview.projects.total}</strong>
                <small>{publishedCount} publicados</small>
              </article>
              <article className="metric-card">
                <span className="metric-icon is-orange">
                  <Eye size={20} aria-hidden="true" />
                </span>
                <span className="metric-label">Visualizaciones</span>
                <strong>{overview.interactions.views}</strong>
                <small>
                  {overview.interactions.downloads} descargas en el ámbito
                </small>
              </article>
              {overview.scope.type === 'GLOBAL' && (
                <>
                  <article className="metric-card">
                    <span className="metric-icon is-brand">
                      <Building2 size={20} aria-hidden="true" />
                    </span>
                    <span className="metric-label">
                      Universidades activas
                    </span>
                    <strong>{overview.universities.active}</strong>
                    <small>Instituciones habilitadas</small>
                  </article>
                  <article className="metric-card">
                    <span className="metric-icon is-blue">
                      <Building2 size={20} aria-hidden="true" />
                    </span>
                    <span className="metric-label">Sedes activas</span>
                    <strong>{overview.campuses.active}</strong>
                    <small>Presencia institucional</small>
                  </article>
                </>
              )}
            </section>

            <div className="dashboard-grid">
              <section className="dashboard-card">
                <div className="dashboard-card-heading">
                  <div>
                    <span className="section-eyebrow">Estado del catálogo</span>
                    <h2>Proyectos por estado</h2>
                  </div>
                  <span className="dashboard-pill">
                    {overview.projects.total} en total
                  </span>
                </div>
                {overview.projects.byStatus.length === 0 ? (
                  <p className="empty-message">
                    Todavía no hay proyectos registrados.
                  </p>
                ) : (
                  <ul className="status-distribution">
                    {overview.projects.byStatus.map((item) => (
                      <li key={item.status}>
                        <div className="status-distribution-head">
                          <span>
                            {projectStatusLabels[item.status] ?? item.status}
                          </span>
                          <strong>{item.count}</strong>
                        </div>
                        <div className="status-distribution-track">
                          <span
                            className={`status-distribution-fill is-${item.status.toLowerCase()}`}
                            style={{
                              width: `${Math.round((item.count / maxStatusCount) * 100)}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="dashboard-card">
                <div className="dashboard-card-heading">
                  <div>
                    <span className="section-eyebrow">Comunidad</span>
                    <h2>Carreras con más proyectos</h2>
                  </div>
                  <span className="metric-icon is-brand">
                    <GraduationCap size={18} aria-hidden="true" />
                  </span>
                </div>
                {overview.topCareers.length === 0 ? (
                  <p className="empty-message">
                    Aún no hay proyectos asociados a carreras.
                  </p>
                ) : (
                  <ol className="ranking-list">
                    {overview.topCareers.map((career, index) => (
                      <li key={career.id}>
                        <span className="ranking-position">{index + 1}</span>
                        <span className="ranking-copy">
                          <strong>{career.name}</strong>
                          <small>
                            {career.count}{' '}
                            {career.count === 1 ? 'proyecto' : 'proyectos'}
                          </small>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>

              <section className="dashboard-card">
                <div className="dashboard-card-heading">
                  <div>
                    <span className="section-eyebrow">Temas emergentes</span>
                    <h2>Palabras clave frecuentes</h2>
                  </div>
                  <span className="metric-icon is-orange">
                    <Tags size={18} aria-hidden="true" />
                  </span>
                </div>
                {overview.topKeywords.length === 0 ? (
                  <p className="empty-message">
                    Las palabras clave aparecerán cuando existan proyectos.
                  </p>
                ) : (
                  <ul className="keyword-ranking">
                    {overview.topKeywords.map((keyword) => (
                      <li key={keyword.keyword}>
                        <span>{keyword.keyword}</span>
                        <strong>{keyword.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <section className="dashboard-card">
              <div className="dashboard-card-heading">
                <div>
                  <span className="section-eyebrow">Mayor impacto</span>
                  <h2>Proyectos destacados</h2>
                </div>
                <span className="dashboard-pill">Top {overview.topProjects.length}</span>
              </div>
              {overview.topProjects.length === 0 ? (
                <p className="empty-message">
                  Publica proyectos para comenzar a medir su impacto.
                </p>
              ) : (
                <div className="top-projects-table-wrap">
                  <table className="top-projects-table">
                    <thead>
                      <tr>
                        <th scope="col">Proyecto</th>
                        <th scope="col">Universidad</th>
                        <th scope="col">
                          <Eye size={14} aria-hidden="true" />
                          <span className="visually-hidden">
                            Visualizaciones
                          </span>
                        </th>
                        <th scope="col">
                          <Download size={14} aria-hidden="true" />
                          <span className="visually-hidden">Descargas</span>
                        </th>
                        <th scope="col">
                          <Heart size={14} aria-hidden="true" />
                          <span className="visually-hidden">Me gusta</span>
                        </th>
                        <th scope="col">
                          <Star size={14} aria-hidden="true" />
                          <span className="visually-hidden">
                            Favoritos
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.topProjects.map((project) => (
                        <tr key={project.id}>
                          <td>
                            <button
                              className="text-link"
                              type="button"
                              onClick={() =>
                                onNavigate(`/proyectos/${project.id}`)
                              }
                            >
                              {project.title}
                            </button>
                          </td>
                          <td>{project.universityName}</td>
                          <td>{project.viewCount}</td>
                          <td>{project.downloadCount}</td>
                          <td>{project.likeCount}</td>
                          <td>{project.favoriteCount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </AdminWorkspace>
  )
}
