import type { ProjectDetail } from '../types/project-types'

interface ProjectWorkspaceOverviewProps {
  project: ProjectDetail
}

export function ProjectWorkspaceOverview({
  project,
}: ProjectWorkspaceOverviewProps) {
  return (
    <div className="project-readme-layout">
      <article className="project-detail-card project-readme-card">
        <span className="section-eyebrow">Descripción del proyecto</span>
        <h2>Acerca de este proyecto</h2>
        <p className="project-detail-description">{project.description}</p>
        {project.keywords.length > 0 && (
          <div className="project-keywords" aria-label="Temas del proyecto">
            {project.keywords.map((keyword) => (
              <span className="project-keyword" key={keyword}>
                {keyword}
              </span>
            ))}
          </div>
        )}
        <dl className="project-readme-metadata">
          <div>
            <dt>Universidad</dt>
            <dd>{project.universityName}</dd>
          </div>
          {project.facultyName && (
            <div>
              <dt>Facultad</dt>
              <dd>{project.facultyName}</dd>
            </div>
          )}
          {project.careerName && (
            <div>
              <dt>Carrera</dt>
              <dd>{project.careerName}</dd>
            </div>
          )}
        </dl>
      </article>

      <aside className="project-detail-card project-readme-aside">
        <span className="section-eyebrow">Personas</span>
        <h2>Equipo del proyecto</h2>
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
            </li>
          ))}
          {project.director && (
            <li key={`director-${project.director.id}`}>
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
          {project.members.length === 0 && !project.director && (
            <li className="project-team-empty">Aún no hay integrantes.</li>
          )}
        </ul>
      </aside>
    </div>
  )
}
