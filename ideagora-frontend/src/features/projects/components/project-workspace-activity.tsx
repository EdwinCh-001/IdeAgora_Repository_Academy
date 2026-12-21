import { useState } from 'react'
import { Send } from 'lucide-react'
import type { FormEventHandler } from 'react'
import { formatProjectDate } from '../hooks/use-project-workspace'
import type {
  ProjectActivityEvent,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectReview,
} from '../types/project-types'
import { getProjectActivityLabel } from './project-activity-utils'

interface ProjectWorkspaceActivityProps {
  mode?: 'history' | 'collaboration'
  initialSection?: 'timeline' | 'feedback' | 'reviews'
  feedbackLabel?: string
  activity: ProjectActivityEvent[]
  activityError: string
  activityLoading: boolean
  feedback: ProjectFeedback[]
  feedbackError: string
  feedbackBody: string
  feedbackCategory: ProjectFeedbackCategory
  reviews: ProjectReview[]
  reviewError: string
  reviewDecision: ProjectReview['decision']
  reviewComments: string
  isWorking: boolean
  canReview: boolean
  showReviewNotPending: boolean
  onFeedbackBodyChange: (value: string) => void
  onFeedbackCategoryChange: (value: ProjectFeedbackCategory) => void
  onAddFeedback: FormEventHandler<HTMLFormElement>
  onReviewDecisionChange: (value: ProjectReview['decision']) => void
  onReviewCommentsChange: (value: string) => void
  onSubmitReview: FormEventHandler<HTMLFormElement>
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

export function ProjectWorkspaceActivity({
  mode = 'history',
  initialSection,
  feedbackLabel = 'Observaciones',
  activity,
  activityError,
  activityLoading,
  feedback,
  feedbackError,
  feedbackBody,
  feedbackCategory,
  reviews,
  reviewError,
  reviewDecision,
  reviewComments,
  isWorking,
  canReview,
  showReviewNotPending,
  onFeedbackBodyChange,
  onFeedbackCategoryChange,
  onAddFeedback,
  onReviewDecisionChange,
  onReviewCommentsChange,
  onSubmitReview,
}: ProjectWorkspaceActivityProps) {
  const [activeSection, setActiveSection] = useState<
    'timeline' | 'feedback' | 'reviews'
  >(initialSection ?? (mode === 'collaboration' ? 'feedback' : 'timeline'))
  const recentFeedback = [...feedback].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  )
  const recentReviews = [...reviews].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() -
      new Date(first.createdAt).getTime(),
  )

  return (
    <section
      className={`project-detail-card project-activity-card ${
        mode === 'collaboration' ? 'is-collaboration' : ''
      }`}
    >
      <div className="project-workspace-section-heading">
        <div>
          <span className="section-eyebrow">
            {mode === 'collaboration' ? 'Colaboración' : 'Seguimiento'}
          </span>
          <h2>
            {mode === 'collaboration'
              ? 'Observaciones y revisión'
              : 'Actividad del proyecto'}
          </h2>
        </div>
      </div>
      <div
        className="project-activity-tabs"
        role="group"
        aria-label={
          mode === 'collaboration'
            ? 'Colaboración del proyecto'
            : 'Historial de actividad'
        }
      >
        {mode === 'history' && (
          <button
            type="button"
            aria-pressed={activeSection === 'timeline'}
            onClick={() => setActiveSection('timeline')}
          >
            Historial <span>{activity.length}</span>
          </button>
        )}
        <button
          type="button"
          aria-pressed={activeSection === 'feedback'}
          onClick={() => setActiveSection('feedback')}
        >
          {feedbackLabel} <span>{feedback.length}</span>
        </button>
        <button
          type="button"
          aria-pressed={activeSection === 'reviews'}
          onClick={() => setActiveSection('reviews')}
        >
          Revisiones y correcciones <span>{reviews.length}</span>
        </button>
      </div>

      {activeSection === 'timeline' ? (
        <section className="project-activity-content">
          <h3>Historial del proyecto</h3>
          {activityLoading ? (
            <p role="status">Cargando historial del proyecto…</p>
          ) : activityError ? (
            <p className="form-error" role="alert">
              {activityError}
            </p>
          ) : activity.length === 0 ? (
            <p>Aún no hay eventos registrados.</p>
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
        </section>
      ) : activeSection === 'feedback' ? (
        <section className="project-activity-content">
          <h3>
            {feedbackLabel === 'Retroalimentar'
              ? 'Retroalimentación al equipo'
              : 'Observaciones del equipo'}
          </h3>
          {feedbackError ? (
            <p className="form-error" role="alert">
              {feedbackError}
            </p>
          ) : recentFeedback.length === 0 ? (
            <p>Aún no hay observaciones.</p>
          ) : (
            <ol className="project-feedback-list">
              {recentFeedback.map((entry) => (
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
                      {formatProjectDate(entry.createdAt)}
                    </span>
                  </div>
                  <p>{entry.body}</p>
                </li>
              ))}
            </ol>
          )}
          <details className="project-activity-composer">
            <summary>Agregar observación</summary>
            <form className="project-inline-form" onSubmit={onAddFeedback}>
              <label className="form-field">
                <span>Tipo de observación</span>
                <select
                  value={feedbackCategory}
                  onChange={(event) =>
                    onFeedbackCategoryChange(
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
                  onChange={(event) => onFeedbackBodyChange(event.target.value)}
                />
              </label>
              <button
                className="button button-secondary"
                type="submit"
                disabled={isWorking}
              >
                <Send size={16} aria-hidden="true" />
                Publicar observación
              </button>
            </form>
          </details>
        </section>
      ) : (
        <section className="project-activity-content">
          <h3>Historial de revisiones</h3>
          {reviewError ? (
            <p className="form-error" role="alert">
              {reviewError}
            </p>
          ) : recentReviews.length === 0 ? (
            <p>Aún no hay decisiones de revisión.</p>
          ) : (
            <ol className="project-feedback-list project-review-history">
              {recentReviews.map((review) => (
                <li key={review.id}>
                  <div>
                    <strong
                      className={`project-review-status project-review-status-${review.decision.toLowerCase()}`}
                    >
                      {reviewLabels[review.decision]}
                    </strong>
                    <span>
                      {review.reviewer.firstName} {review.reviewer.lastName}
                      {' · '}
                      {formatProjectDate(review.createdAt)}
                    </span>
                  </div>
                  <p>
                    {review.comments ||
                      'No se añadieron observaciones a esta revisión.'}
                  </p>
                </li>
              ))}
            </ol>
          )}
          {canReview && (
            <details className="project-activity-composer">
              <summary>Registrar una revisión</summary>
              <form className="project-inline-form" onSubmit={onSubmitReview}>
                <label className="form-field">
                  <span>Decisión</span>
                  <select
                    value={reviewDecision}
                    onChange={(event) =>
                      onReviewDecisionChange(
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
                  <span>Observaciones de revisión</span>
                  <textarea
                    minLength={5}
                    maxLength={2000}
                    rows={3}
                    value={reviewComments}
                    onChange={(event) =>
                      onReviewCommentsChange(event.target.value)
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
            </details>
          )}
          {showReviewNotPending && (
            <p>El proyecto no está pendiente de revisión.</p>
          )}
        </section>
      )}
    </section>
  )
}
