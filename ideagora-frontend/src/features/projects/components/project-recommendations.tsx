import { useEffect, useState } from 'react'
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { projectsApi } from '../api/projects-api'
import type {
  ProjectRecommendationResponse,
  ProjectSummary,
} from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'

interface ProjectRecommendationsProps {
  onNavigate: (path: string) => void
}

function projectArea(project: ProjectSummary): string {
  return (
    project.careerName || project.facultyName || project.universityName
  )
}

export function ProjectRecommendations({
  onNavigate,
}: ProjectRecommendationsProps) {
  const [reloadToken, setReloadToken] = useState(0)
  const [result, setResult] = useState<{
    key: number
    data: ProjectRecommendationResponse | null
    error: string
  }>({ key: -1, data: null, error: '' })
  const activeResult = result.key === reloadToken ? result : null

  useEffect(() => {
    const controller = new AbortController()
    void projectsApi
      .getRecommendations(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setResult({ key: reloadToken, data: result, error: '' })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            key: reloadToken,
            data: null,
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar las recomendaciones.',
            ),
          })
        }
      })
    return () => controller.abort()
  }, [reloadToken])

  const recommendations = activeResult?.data ?? null
  const errorMessage = activeResult?.error ?? ''

  return (
    <section
      className="project-recommendations page-container"
      aria-labelledby="project-recommendations-title"
    >
      <header className="project-recommendations-header">
        <div>
          <span className="section-eyebrow">
            <Sparkles size={15} aria-hidden="true" />
            Descubrimiento inteligente
          </span>
          <h2 id="project-recommendations-title">Recomendados para ti</h2>
          <p>Proyectos relacionados con tus intereses y formación académica.</p>
        </div>
      </header>

      {errorMessage ? (
        <div className="project-recommendations-message" role="alert">
          <p>{errorMessage}</p>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => setReloadToken((current) => current + 1)}
          >
            Reintentar
          </button>
        </div>
      ) : recommendations === null ? (
        <p className="project-recommendations-message" aria-live="polite">
          Calculando recomendaciones…
        </p>
      ) : !recommendations.profileReady ? (
        <p className="project-recommendations-message">
          Completa tus intereses o información académica en tu perfil para
          recibir recomendaciones personalizadas.
        </p>
      ) : recommendations.items.length === 0 ? (
        <p className="project-recommendations-message">
          Aún no encontramos proyectos publicados relacionados con tu perfil.
        </p>
      ) : (
        <div className="project-recommendations-grid">
          {recommendations.items.map(({ project }) => (
            <button
              className="project-recommendation-card"
              type="button"
              key={project.id}
              onClick={() => onNavigate(`/proyectos/${project.id}`)}
            >
              <span className="project-recommendation-area">{projectArea(project)}</span>
              <strong>{project.title}</strong>
              <span className="project-recommendation-description">
                {project.description}
              </span>
              <span className="project-recommendation-link">
                Ver proyecto <ArrowUpRight size={15} aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
