import { m } from 'framer-motion'
import {
  BadgeCheck,
  Download,
  FileText,
  Link as LinkIcon,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import type { UseFormReturn } from 'react-hook-form'
import { isValidAcademicYear } from '../application/director-profile-form'
import { profileSteps } from './director-profile-steps'
import type { DirectorProfileFormValues } from '../schemas/director-profile-schema'
import type {
  DirectorAcademicDegree,
  DirectorProfile,
  DirectorWorkExperience,
} from '../types/director-profile'

interface DirectorProfileStepFieldsProps {
  activeStep: number
  academicDegrees: DirectorAcademicDegree[]
  downloadingId: string | null
  fileInputKey: number
  form: UseFormReturn<DirectorProfileFormValues>
  isApplication: boolean
  profile: DirectorProfile | null
  selectedFiles: File[]
  specializations: string[]
  stepError: string
  summaryLength: number
  workExperience: DirectorWorkExperience[]
  onAddAcademicDegree: () => void
  onAddSpecialization: () => void
  onAddWorkExperience: () => void
  onDownload: (documentId: string, fileName: string) => void
  onRemoveAcademicDegree: (index: number) => void
  onRemoveSelectedDocument: (index: number) => void
  onRemoveSpecialization: (index: number) => void
  onRemoveWorkExperience: (index: number) => void
  onReplaceSelectedDocument: (index: number, file: File) => void
  onSelectDocuments: (files: FileList | null) => void
  onUpdateAcademicDegree: (
    index: number,
    field: keyof DirectorAcademicDegree,
    value: string,
  ) => void
  onUpdateSpecialization: (index: number, value: string) => void
  onUpdateWorkExperience: (
    index: number,
    field: keyof DirectorWorkExperience,
    value: string,
  ) => void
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

export function DirectorProfileStepFields({
  activeStep,
  academicDegrees,
  downloadingId,
  fileInputKey,
  form,
  isApplication,
  profile,
  selectedFiles,
  specializations,
  stepError,
  summaryLength,
  workExperience,
  onAddAcademicDegree,
  onAddSpecialization,
  onAddWorkExperience,
  onDownload,
  onRemoveAcademicDegree,
  onRemoveSelectedDocument,
  onRemoveSpecialization,
  onRemoveWorkExperience,
  onReplaceSelectedDocument,
  onSelectDocuments,
  onUpdateAcademicDegree,
  onUpdateSpecialization,
  onUpdateWorkExperience,
}: DirectorProfileStepFieldsProps) {
  const StepIcon = profileSteps[activeStep].icon
  const maximumDate = `${new Date().getFullYear()}-12-31`

  return (
    <m.section
      className="profile-step-content"
      key={activeStep}
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22 }}
      aria-labelledby="profile-step-title"
    >
      <div
        className={
          isApplication
            ? 'profile-step-intro profile-application-step-intro'
            : 'profile-step-intro'
        }
      >
        {!isApplication && (
          <span className="profile-step-large-icon">
            <StepIcon size={22} aria-hidden="true" />
          </span>
        )}
        <div>
          {!isApplication && (
            <span className="section-eyebrow">Paso {activeStep + 1}</span>
          )}
          <h2 id="profile-step-title">{profileSteps[activeStep].title}</h2>
          {!isApplication && <p>{profileSteps[activeStep].description}</p>}
        </div>
      </div>

      {activeStep === 0 && (
        <div className="profile-step-fields">
          <label className="field profile-summary-field">
            <span className="field-label">Resumen profesional</span>
            <span className="field-hint">
              {isApplication
                ? 'Cuéntanos tu experiencia, tus fortalezas y por qué quieres acompañar proyectos.'
                : 'Resume tu trayectoria y el aporte que puedes brindar a un proyecto.'}
            </span>
            <textarea
              className="profile-summary-textarea"
              rows={5}
              maxLength={3000}
              placeholder={
                isApplication
                  ? 'Escribe tu resumen profesional'
                  : 'Soy profesional en… Mi experiencia se enfoca en…'
              }
              {...form.register('summary')}
              aria-invalid={Boolean(form.formState.errors.summary)}
            />
            <span className="profile-character-count">
              {summaryLength} / 3000
            </span>
            {form.formState.errors.summary && (
              <span className="field-error">
                {form.formState.errors.summary.message}
              </span>
            )}
          </label>
          {!isApplication && (
            <div className="profile-tip">
              <Sparkles size={17} aria-hidden="true" />
              <p>
                Consejo: empieza con tu especialidad y destaca el tipo de
                proyectos en los que te gustaría participar.
              </p>
            </div>
          )}
        </div>
      )}

      {activeStep === 1 && (
        <div className="profile-step-fields profile-repeat-sections">
          <section className="profile-repeat-section">
            <div className="profile-repeat-heading">
              <h3>Áreas de especialización</h3>
              <button
                className="profile-repeat-add"
                type="button"
                onClick={onAddSpecialization}
              >
                <Plus size={16} aria-hidden="true" />
                Añadir área
              </button>
            </div>
            <div className="profile-repeat-list">
              {specializations.map((item, index) => (
                <div
                  className="profile-repeat-row profile-area-row"
                  key={index}
                >
                  <label className="field">
                    <span className="field-label">Área {index + 1}</span>
                    <input
                      value={item}
                      onChange={(event) =>
                        onUpdateSpecialization(index, event.currentTarget.value)
                      }
                      aria-label={`Área de especialización ${index + 1}`}
                    />
                  </label>
                  {specializations.length > 1 && (
                    <button
                      className="profile-repeat-remove"
                      type="button"
                      aria-label={`Eliminar área ${index + 1}`}
                      onClick={() => onRemoveSpecialization(index)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="profile-repeat-section">
            <div className="profile-repeat-heading">
              <h3>Títulos académicos</h3>
              <button
                className="profile-repeat-add"
                type="button"
                onClick={onAddAcademicDegree}
              >
                <Plus size={16} aria-hidden="true" />
                Añadir título
              </button>
            </div>
            <div className="profile-repeat-list">
              {academicDegrees.map((item, index) => (
                <div
                  className="profile-repeat-row profile-degree-row"
                  key={index}
                >
                  <label className="field">
                    <span className="field-label">Título</span>
                    <input
                      value={item.title}
                      onChange={(event) =>
                        onUpdateAcademicDegree(
                          index,
                          'title',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Institución</span>
                    <input
                      value={item.institution}
                      onChange={(event) =>
                        onUpdateAcademicDegree(
                          index,
                          'institution',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Año</span>
                    <input
                      type="date"
                      min="1900-01-01"
                      max={maximumDate}
                      value={
                        /^\d{4}$/.test(item.year)
                          ? `${item.year}-01-01`
                          : item.year
                      }
                      aria-label={`Año de graduación ${index + 1}`}
                      aria-invalid={!isValidAcademicYear(item.year)}
                      onChange={(event) =>
                        onUpdateAcademicDegree(
                          index,
                          'year',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  {academicDegrees.length > 1 && (
                    <button
                      className="profile-repeat-remove"
                      type="button"
                      aria-label={`Eliminar título ${index + 1}`}
                      onClick={() => onRemoveAcademicDegree(index)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeStep === 2 && (
        <div className="profile-step-fields profile-repeat-sections">
          <section className="profile-repeat-section">
            <div className="profile-repeat-heading">
              <h3>Experiencia laboral</h3>
              <button
                className="profile-repeat-add"
                type="button"
                onClick={onAddWorkExperience}
              >
                <Plus size={16} aria-hidden="true" />
                Añadir experiencia
              </button>
            </div>
            <div className="profile-repeat-list">
              {workExperience.map((item, index) => (
                <div
                  className="profile-repeat-row profile-experience-row"
                  key={index}
                >
                  <label className="field">
                    <span className="field-label">Cargo</span>
                    <input
                      value={item.position}
                      onChange={(event) =>
                        onUpdateWorkExperience(
                          index,
                          'position',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Institución</span>
                    <input
                      value={item.institution}
                      onChange={(event) =>
                        onUpdateWorkExperience(
                          index,
                          'institution',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Periodo</span>
                    <input
                      value={item.period}
                      onChange={(event) =>
                        onUpdateWorkExperience(
                          index,
                          'period',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  <label className="field">
                    <span className="field-label">Descripción</span>
                    <textarea
                      rows={2}
                      value={item.description}
                      onChange={(event) =>
                        onUpdateWorkExperience(
                          index,
                          'description',
                          event.currentTarget.value,
                        )
                      }
                    />
                  </label>
                  {workExperience.length > 1 && (
                    <button
                      className="profile-repeat-remove"
                      type="button"
                      aria-label={`Eliminar experiencia ${index + 1}`}
                      onClick={() => onRemoveWorkExperience(index)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
          {!isApplication && (
            <label className="field">
              <span className="field-label">
                Enlaces profesionales · Opcional
              </span>
              <textarea
                rows={3}
                placeholder="https://www.linkedin.com/in/tu-perfil"
                {...form.register('externalLinksText')}
              />
              {form.formState.errors.externalLinksText && (
                <span className="field-error">
                  {form.formState.errors.externalLinksText.message}
                </span>
              )}
            </label>
          )}
        </div>
      )}

      {activeStep === 3 && (
        <div className="profile-step-fields profile-submit-step">
          {!isApplication && (
            <div className="profile-submit-summary">
              <span className="profile-submit-summary-icon">
                <BadgeCheck size={20} aria-hidden="true" />
              </span>
              <div>
                <strong>
                  Tu información profesional está lista para revisión
                </strong>
                <p>
                  Puedes adjuntar respaldos en PDF antes de enviar tu perfil.
                </p>
              </div>
            </div>
          )}
          <label className="profile-file-picker">
            <span className="profile-file-icon">
              <Upload size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>
                {isApplication
                  ? 'Sube tus certificados'
                  : 'Adjunta documentos de respaldo'}
              </strong>
              <small>PDF · máximo 10 MB cada uno</small>
              {selectedFiles.length > 0 && (
                <small className="profile-selected-file">
                  {selectedFiles.length}{' '}
                  {selectedFiles.length === 1
                    ? 'documento listo para adjuntar'
                    : 'documentos listos para adjuntar'}
                </small>
              )}
            </span>
            <span className="button button-outline profile-file-button">
              Elegir archivos
            </span>
            <input
              key={fileInputKey}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              aria-label="Selecciona documentos PDF"
              onChange={(event) => {
                onSelectDocuments(event.currentTarget.files)
                event.currentTarget.value = ''
              }}
            />
          </label>
          {selectedFiles.length > 0 && (
            <div className="profile-saved-documents">
              <h3>Archivos por adjuntar</h3>
              <ul className="profile-document-list">
                {selectedFiles.map((file, index) => (
                  <li key={`${file.name}-${file.lastModified}-${index}`}>
                    <span className="profile-document-icon">
                      <FileText size={17} aria-hidden="true" />
                    </span>
                    <div>
                      <strong>{file.name}</strong>
                      <small>{formatBytes(file.size)}</small>
                    </div>
                    <label className="profile-replace-file-button">
                      <Pencil size={15} aria-hidden="true" />
                      <span>Cambiar</span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        aria-label={`Cambiar ${file.name}`}
                        onChange={(event) => {
                          const replacement = event.currentTarget.files?.[0]
                          if (replacement) {
                            onReplaceSelectedDocument(index, replacement)
                          }
                          event.currentTarget.value = ''
                        }}
                      />
                    </label>
                    <button
                      className="profile-remove-file-button"
                      type="button"
                      aria-label={`Eliminar ${file.name}`}
                      onClick={() => onRemoveSelectedDocument(index)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {profile && profile.documents.length > 0 && (
            <div className="profile-saved-documents">
              <h3>Documentos adjuntos</h3>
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
                      aria-label={`Descargar ${document.fileName}`}
                      title="Descargar documento"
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
            </div>
          )}
          {!isApplication && (
            <div className="profile-submit-note">
              <LinkIcon size={16} aria-hidden="true" />
              <span>
                {profile
                  ? 'Al guardar cambios, la revisión se reinicia y el perfil vuelve a quedar pendiente.'
                  : 'Al enviar, tu perfil quedará pendiente hasta que lo revise tu institución.'}
              </span>
            </div>
          )}
        </div>
      )}

      {stepError && (
        <p className="form-error profile-step-error" role="alert">
          {stepError}
        </p>
      )}
    </m.section>
  )
}
