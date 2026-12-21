import { Download, Eye, EyeOff, FileText } from 'lucide-react'
import type { DirectorProfile } from '../types/director-profile'

interface DirectorProfileOverviewProps {
  profile: DirectorProfile
  previewDocumentId: string | null
  previewUrl: string | null
  previewingId: string | null
  downloadingId: string | null
  onPreview: (documentId: string, fileName: string) => void
  onDownload: (documentId: string, fileName: string) => void
}

function formatBytes(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function DirectorProfileOverview({
  profile,
  previewDocumentId,
  previewUrl,
  previewingId,
  downloadingId,
  onPreview,
  onDownload,
}: DirectorProfileOverviewProps) {
  const previewedDocument = profile.documents.find(
    (document) => document.id === previewDocumentId,
  )
  const externalLinks = profile.externalLinks.filter((link) =>
    /^https?:\/\//i.test(link),
  )

  return (
    <section className="profile-wizard-card director-profile-overview">
      <section className="director-profile-overview-section">
        <h2>Resumen profesional</h2>
        <p>{profile.summary}</p>
      </section>

      <section className="director-profile-overview-section">
        <h2>Áreas de especialización</h2>
        {profile.specializations.length ? (
          <ul className="director-profile-tags">
            {profile.specializations.map((specialization) => (
              <li key={specialization}>{specialization}</li>
            ))}
          </ul>
        ) : (
          <p>No hay áreas registradas.</p>
        )}
      </section>

      <section className="director-profile-overview-section">
        <h2>Formación académica</h2>
        {profile.academicDegrees.length ? (
          <ul className="director-profile-details-list">
            {profile.academicDegrees.map((degree, index) => (
              <li key={`${degree.title}-${degree.institution}-${index}`}>
                <strong>{degree.title}</strong>
                <span>
                  {degree.institution}
                  {degree.year ? ` · ${degree.year.slice(0, 4)}` : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No hay títulos académicos registrados.</p>
        )}
      </section>

      <section className="director-profile-overview-section">
        <h2>Experiencia profesional</h2>
        {profile.workExperience.length ? (
          <ul className="director-profile-details-list">
            {profile.workExperience.map((experience, index) => (
              <li
                key={`${experience.position}-${experience.institution}-${index}`}
              >
                <strong>{experience.position}</strong>
                <span>
                  {experience.institution}
                  {experience.period ? ` · ${experience.period}` : ''}
                </span>
                {experience.description && <p>{experience.description}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p>No hay experiencia registrada.</p>
        )}
      </section>

      {externalLinks.length > 0 && (
        <section className="director-profile-overview-section">
          <h2>Enlaces profesionales</h2>
          <ul className="director-profile-details-list">
            {externalLinks.map((link) => (
              <li key={link}>
                <a href={link} target="_blank" rel="noreferrer">
                  {link}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="director-profile-overview-section">
        <h2>Documentos de respaldo</h2>
        {profile.documents.length ? (
          <ul className="profile-document-list">
            {profile.documents.map((document) => (
              <li key={document.id}>
                <span className="profile-document-icon">
                  <FileText size={17} aria-hidden="true" />
                </span>
                <div>
                  <strong>{document.fileName}</strong>
                  <small>
                    {formatBytes(document.sizeBytes)} ·{' '}
                    {formatDate(document.uploadedAt)}
                  </small>
                </div>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={
                    previewDocumentId === document.id
                      ? `Ocultar vista previa de ${document.fileName}`
                      : `Vista previa de ${document.fileName}`
                  }
                  disabled={previewingId === document.id}
                  onClick={() =>
                    onPreview(document.id, document.fileName)
                  }
                >
                  {previewDocumentId === document.id ? (
                    <EyeOff size={17} aria-hidden="true" />
                  ) : (
                    <Eye size={17} aria-hidden="true" />
                  )}
                </button>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Descargar ${document.fileName}`}
                  disabled={downloadingId === document.id}
                  onClick={() =>
                    onDownload(document.id, document.fileName)
                  }
                >
                  <Download size={17} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p>No hay documentos de respaldo disponibles.</p>
        )}
        {previewedDocument && (
          <div
            className="director-profile-document-preview"
            aria-label={`Vista previa de ${previewedDocument.fileName}`}
          >
            <h3>{previewedDocument.fileName}</h3>
            {previewUrl ? (
              <iframe
                title={`Vista previa de ${previewedDocument.fileName}`}
                src={previewUrl}
              />
            ) : (
              <p role="status">Preparando vista previa…</p>
            )}
          </div>
        )}
      </section>
    </section>
  )
}
