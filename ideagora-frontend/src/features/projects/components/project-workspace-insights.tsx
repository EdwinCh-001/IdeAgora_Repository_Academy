import type {
  ProjectActivityEvent,
  ProjectDetail,
} from '../types/project-types'
import { formatProjectDate } from '../hooks/use-project-workspace'
import {
  getProjectActivityLabel,
  isProjectContribution,
} from './project-activity-utils'

interface ProjectWorkspaceInsightsProps {
  project: ProjectDetail
  activity: ProjectActivityEvent[]
  activityError: string
  activityLoading: boolean
}

interface ActivityMonth {
  key: string
  label: string
  count: number
}

function getActivityMonths(activity: ProjectActivityEvent[]): ActivityMonth[] {
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1)
    return {
      date,
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: new Intl.DateTimeFormat('es-EC', { month: 'short' }).format(date),
      count: 0,
    }
  })

  activity.forEach((event) => {
    const date = new Date(event.createdAt)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const month = months.find((entry) => entry.key === key)
    if (month) month.count += 1
  })

  return months.map(({ key, label, count }) => ({ key, label, count }))
}

export function ProjectWorkspaceInsights({
  project,
  activity,
  activityError,
  activityLoading,
}: ProjectWorkspaceInsightsProps) {
  const contributions = new Map<
    string,
    { name: string; count: number; latest: string }
  >()
  activity.filter(isProjectContribution).forEach((event) => {
    if (!event.actorId) return
    const contribution = contributions.get(event.actorId) ?? {
      name: event.actorName,
      count: 0,
      latest: event.createdAt,
    }
    contribution.count += 1
    if (new Date(event.createdAt) > new Date(contribution.latest)) {
      contribution.latest = event.createdAt
    }
    contributions.set(event.actorId, contribution)
  })
  const rankedContributors = [...contributions.entries()]
    .map(([id, contribution]) => ({ id, ...contribution }))
    .sort(
      (first, second) =>
        second.count - first.count || first.name.localeCompare(second.name),
    )
  const months = getActivityMonths(activity)
  const maxMonthlyActivity = Math.max(1, ...months.map((month) => month.count))
  const latestActivity = activity.reduce<string | null>(
    (latest, event) =>
      !latest || new Date(event.createdAt) > new Date(latest)
        ? event.createdAt
        : latest,
    null,
  )

  const milestones = [
    { id: 'created', label: 'Proyecto creado', date: project.createdAt },
    ...(project.submittedAt
      ? [
          {
            id: 'submitted',
            label: 'Enviado a revisión',
            date: project.submittedAt,
          },
        ]
      : []),
    ...(project.approvedAt
      ? [{ id: 'approved', label: 'Aprobado', date: project.approvedAt }]
      : []),
    ...(project.publishedAt
      ? [{ id: 'published', label: 'Publicado', date: project.publishedAt }]
      : []),
    ...activity
      .filter((event) => event.action === 'PROJECT_HIDDEN')
      .map((event) => ({
        id: event.id,
        label: 'Ocultado del catálogo',
        date: event.createdAt,
      })),
  ].sort(
    (first, second) =>
      new Date(first.date).getTime() - new Date(second.date).getTime(),
  )

  return (
    <section className="project-detail-card project-insights">
      <div className="project-workspace-section-heading">
        <div>
          <span className="section-eyebrow">Datos del proyecto</span>
          <h2>Análisis del proyecto</h2>
        </div>
      </div>

      {activityError && (
        <p className="form-error" role="alert">
          {activityError}
        </p>
      )}

      <div className="project-insight-stats">
        <article>
          <strong>{activityLoading ? '…' : activity.length}</strong>
          <span>eventos registrados</span>
        </article>
        <article>
          <strong>{activityLoading ? '…' : rankedContributors.length}</strong>
          <span>personas contribuyentes</span>
        </article>
        <article>
          <strong>
            {activityLoading
              ? 'Cargando…'
              : formatProjectDate(latestActivity ?? project.updatedAt)}
          </strong>
          <span>actividad más reciente</span>
        </article>
      </div>

      <div className="project-insights-grid">
        <section className="project-insight-panel">
          <h3>Actividad reciente</h3>
          <p>Eventos registrados por mes, durante los últimos seis meses.</p>
          <div
            className="project-activity-chart"
            role="img"
            aria-label="Actividad mensual del proyecto en los últimos seis meses"
          >
            {months.map((month) => (
              <div className="project-activity-month" key={month.key}>
                <span>{month.count}</span>
                <div>
                  <i
                    style={{
                      height: `${Math.max(
                        month.count === 0 ? 0 : 8,
                        (month.count / maxMonthlyActivity) * 100,
                      )}%`,
                    }}
                  />
                </div>
                <small>{month.label}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="project-insight-panel">
          <h3>Contribuciones</h3>
          <p>
            Acciones de creación, edición, archivos, comentarios y revisión.
          </p>
          {activityLoading ? (
            <p role="status">Cargando contribuciones…</p>
          ) : activityError ? (
            <p>Las contribuciones no están disponibles en este momento.</p>
          ) : rankedContributors.length === 0 ? (
            <p>Aún no hay contribuciones registradas.</p>
          ) : (
            <ol className="project-contributor-list">
              {rankedContributors.map((contributor) => (
                <li key={contributor.id}>
                  <span>
                    <strong>{contributor.name}</strong>
                    <small>
                      Última actividad {formatProjectDate(contributor.latest)}
                    </small>
                  </span>
                  <b>
                    {contributor.count}{' '}
                    {contributor.count === 1 ? 'acción' : 'acciones'}
                  </b>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="project-insight-panel project-milestone-panel">
          <h3>Hitos</h3>
          <ol className="project-milestone-list">
            {milestones.map((milestone) => (
              <li key={milestone.id}>
                <span>{milestone.label}</span>
                <time dateTime={milestone.date}>
                  {formatProjectDate(milestone.date)}
                </time>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <details className="project-insight-event-details">
        <summary>Ver registro completo ({activity.length})</summary>
        {activityError ? (
          <p>El registro no se pudo cargar.</p>
        ) : activityLoading ? (
          <p role="status">Cargando historial…</p>
        ) : activity.length === 0 ? (
          <p>No hay actividad histórica para mostrar.</p>
        ) : (
          <ol className="project-activity-timeline">
            {activity.map((event) => (
              <li key={event.id}>
                <div>
                  <strong>{getProjectActivityLabel(event.action)}</strong>
                  <span>{event.actorName}</span>
                </div>
                <time dateTime={event.createdAt}>
                  {formatProjectDate(event.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        )}
      </details>
    </section>
  )
}
