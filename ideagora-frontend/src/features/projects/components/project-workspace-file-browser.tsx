import { useEffect, useRef, useState } from 'react'
import {
  Download,
  Eye,
  FilePlus2,
  FileText,
  History,
  LoaderCircle,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react'
import type { FormEvent, FormEventHandler, ReactNode } from 'react'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { projectsApi } from '../api/projects-api'
import {
  formatProjectDate,
  formatProjectFileSize,
} from '../hooks/use-project-workspace'
import type { ProjectFile } from '../types/project-types'

interface ProjectWorkspaceFileBrowserProps {
  projectId: string
  workspaceContent: ReactNode
  files: ProjectFile[]
  fileVersions: Record<string, { items: ProjectFile[]; error: string }>
  openVersionsFor: string | null
  canManageFiles: boolean
  isWorking: boolean
  selectedFile: File | null
  fileDescription: string
  fileInputVersion: number
  onDownload: (fileId: string, fileName: string) => void
  onToggleVersions: (fileId: string) => void
  onReplaceFile: (
    fileId: string,
    file: File,
    description: string,
  ) => Promise<boolean>
  onRemoveFile: (fileId: string, fileName: string) => Promise<boolean>
  onSelectedFileChange: (file: File | null) => void
  onFileDescriptionChange: (description: string) => void
  onUpload: FormEventHandler<HTMLFormElement>
}

export function ProjectWorkspaceFileBrowser({
  projectId,
  workspaceContent,
  files,
  fileVersions,
  openVersionsFor,
  canManageFiles,
  isWorking,
  selectedFile,
  fileDescription,
  fileInputVersion,
  onDownload,
  onToggleVersions,
  onReplaceFile,
  onRemoveFile,
  onSelectedFileChange,
  onFileDescriptionChange,
  onUpload,
}: ProjectWorkspaceFileBrowserProps) {
  const [previewedFile, setPreviewedFile] = useState<ProjectFile | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewError, setPreviewError] = useState('')
  const [isPreviewingFile, setIsPreviewingFile] = useState(false)
  const [replacingFileId, setReplacingFileId] = useState<string | null>(null)
  const [replacementFile, setReplacementFile] = useState<File | null>(null)
  const [replacementDescription, setReplacementDescription] = useState('')
  const previewUrlRef = useRef<string | null>(null)

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    },
    [],
  )

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewedFile(null)
    setPreviewUrl(null)
    setPreviewError('')
  }

  const previewFile = async (file: ProjectFile) => {
    const mimeType = file.mimeType.toLowerCase()
    const supportsPreview =
      mimeType === 'application/pdf' || mimeType.startsWith('image/')
    if (
      previewedFile?.id === file.id &&
      (previewUrl || isPreviewingFile || !supportsPreview)
    ) {
      return
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewedFile(file)
    setPreviewUrl(null)
    setPreviewError('')
    if (!supportsPreview) {
      setIsPreviewingFile(false)
      return
    }

    setIsPreviewingFile(true)
    try {
      const blob = await projectsApi.downloadPrivateFile(projectId, file.id)
      const url = URL.createObjectURL(blob)
      previewUrlRef.current = url
      setPreviewUrl(url)
    } catch (error) {
      setPreviewError(
        getApiErrorMessage(error, `No se pudo abrir ${file.fileName}.`),
      )
    } finally {
      setIsPreviewingFile(false)
    }
  }

  const openReplacementForm = (file: ProjectFile) => {
    setReplacingFileId(file.id)
    setReplacementFile(null)
    setReplacementDescription(file.description ?? '')
  }

  const closeReplacementForm = () => {
    setReplacingFileId(null)
    setReplacementFile(null)
    setReplacementDescription('')
  }

  const submitReplacement = async (
    event: FormEvent<HTMLFormElement>,
    file: ProjectFile,
  ) => {
    event.preventDefault()
    if (!replacementFile) return
    const replaced = await onReplaceFile(
      file.id,
      replacementFile,
      replacementDescription,
    )
    if (replaced) closeReplacementForm()
  }

  const removeFile = async (file: ProjectFile) => {
    const removed = await onRemoveFile(file.id, file.fileName)
    if (removed && previewedFile?.groupId === file.groupId) closePreview()
    if (removed && replacingFileId === file.id) closeReplacementForm()
  }

  return (
    <div className="project-documents-layout">
      <div className="project-workspace-sidebar">
        {workspaceContent}
        <section className="project-detail-card project-files-card">
          <div className="project-workspace-section-heading">
            <div>
              <span className="section-eyebrow">Documentación</span>
              <h2>Archivos de trabajo</h2>
            </div>
            <span className="project-workspace-count">
              {files.length} documentos
            </span>
          </div>
          <div className="project-document-browser">
        {files.length === 0 ? (
          <p>Aún no hay archivos asociados.</p>
        ) : (
          <ul className="project-file-list">
            {files.map((file) => (
              <li
                className={previewedFile?.id === file.id ? 'is-selected' : ''}
                key={file.id}
              >
                <button
                  className="project-file-select"
                  type="button"
                  aria-label={`Ver ${file.fileName}`}
                  aria-pressed={previewedFile?.id === file.id}
                  disabled={isPreviewingFile}
                  onClick={() => void previewFile(file)}
                >
                  <span className="project-file-icon">
                    <FileText size={18} aria-hidden="true" />
                  </span>
                  <span className="project-file-copy">
                    <strong>{file.fileName}</strong>
                    <small>
                      Versión {file.version} ·{' '}
                      {formatProjectFileSize(file.sizeBytes)}
                    </small>
                    {file.description && (
                      <small className="project-file-description">
                        {file.description}
                      </small>
                    )}
                  </span>
                  <Eye size={17} aria-hidden="true" />
                </button>
                <div className="project-file-actions">
                  <button
                    className="project-icon-action"
                    type="button"
                    disabled={isWorking}
                    aria-label={`Descargar ${file.fileName}`}
                    onClick={() => onDownload(file.id, file.fileName)}
                  >
                    <Download size={17} aria-hidden="true" />
                  </button>
                  <button
                    className={`project-icon-action ${
                      openVersionsFor === file.id ? 'is-active' : ''
                    }`}
                    type="button"
                    aria-label={`Ver historial de ${file.fileName}`}
                    aria-expanded={openVersionsFor === file.id}
                    onClick={() => onToggleVersions(file.id)}
                  >
                    <History size={17} aria-hidden="true" />
                  </button>
                  {canManageFiles && (
                    <>
                      <button
                        className="project-icon-action"
                        type="button"
                        disabled={isWorking}
                        aria-label={`Cambiar archivo ${file.fileName}`}
                        aria-expanded={replacingFileId === file.id}
                        onClick={() =>
                          replacingFileId === file.id
                            ? closeReplacementForm()
                            : openReplacementForm(file)
                        }
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>
                      <button
                        className="project-icon-action is-destructive"
                        type="button"
                        disabled={isWorking}
                        aria-label={`Eliminar archivo ${file.fileName}`}
                        onClick={() => void removeFile(file)}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
                {canManageFiles && replacingFileId === file.id && (
                  <form
                    className="project-file-replacement-form"
                    onSubmit={(event) => void submitReplacement(event, file)}
                  >
                    <label className="form-field">
                      <span>Nueva versión (máximo 10 MB)</span>
                      <input
                        type="file"
                        accept=".pdf,.docx,.zip,.jpg,.jpeg,.png"
                        required
                        onChange={(event) =>
                          setReplacementFile(
                            event.target.files?.[0] ?? null,
                          )
                        }
                      />
                    </label>
                    <label className="form-field">
                      <span>Descripción del archivo</span>
                      <input
                        maxLength={300}
                        value={replacementDescription}
                        onChange={(event) =>
                          setReplacementDescription(event.target.value)
                        }
                      />
                    </label>
                    <div className="project-form-actions">
                      <button
                        className="button button-ghost"
                        type="button"
                        disabled={isWorking}
                        onClick={closeReplacementForm}
                      >
                        Cancelar
                      </button>
                      <button
                        className="button button-primary"
                        type="submit"
                        disabled={isWorking || !replacementFile}
                      >
                        <Upload size={16} aria-hidden="true" />
                        Subir versión
                      </button>
                    </div>
                  </form>
                )}
                {openVersionsFor === file.id && (
                  <div className="project-file-version-history">
                    <strong>Historial de versiones</strong>
                    {fileVersions[file.id]?.error ? (
                      <p className="form-error" role="alert">
                        {fileVersions[file.id].error}
                      </p>
                    ) : fileVersions[file.id] ? (
                      <ul>
                        {fileVersions[file.id].items.map((version) => (
                          <li key={version.id}>
                            <span>
                              Versión {version.version} ·{' '}
                              {formatProjectDate(version.uploadedAt)} ·{' '}
                              {formatProjectFileSize(version.sizeBytes)}
                            </span>
                            <div>
                              <button
                                className="text-link"
                                type="button"
                                disabled={isPreviewingFile}
                                onClick={() => void previewFile(version)}
                              >
                                Ver
                              </button>
                              <button
                                className="text-link"
                                type="button"
                                disabled={isWorking}
                                onClick={() =>
                                  onDownload(version.id, version.fileName)
                                }
                              >
                                Descargar
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p role="status">Cargando versiones…</p>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {canManageFiles && (
          <form className="project-inline-form" onSubmit={onUpload}>
            <label className="form-field">
              <span>Agregar archivo (máximo 10 MB)</span>
              <input
                key={fileInputVersion}
                type="file"
                accept=".pdf,.docx,.zip,.jpg,.jpeg,.png"
                required
                onChange={(event) =>
                  onSelectedFileChange(event.target.files?.[0] ?? null)
                }
              />
              {selectedFile && <small>{selectedFile.name}</small>}
            </label>
            <label className="form-field">
              <span>Descripción (opcional)</span>
              <input
                maxLength={300}
                value={fileDescription}
                onChange={(event) =>
                  onFileDescriptionChange(event.target.value)
                }
              />
            </label>
            <button
              className="button button-secondary"
              type="submit"
              disabled={isWorking}
            >
              <FilePlus2 size={16} aria-hidden="true" />
              Cargar archivo
            </button>
          </form>
        )}
          </div>
        </section>
      </div>

      <aside
        className="project-document-preview"
        aria-live="polite"
        aria-label="Vista previa del documento"
      >
        {!previewedFile ? (
          <div className="project-document-preview-empty">
            <Eye size={24} aria-hidden="true" />
            <strong>Vista previa</strong>
            <p>Selecciona un archivo para verlo aquí.</p>
          </div>
        ) : (
          <>
            <div className="project-document-preview-heading">
              <div>
                <span className="section-eyebrow">Vista previa</span>
                <h3>{previewedFile.fileName}</h3>
              </div>
              <button
                className="text-link"
                type="button"
                disabled={isPreviewingFile}
                onClick={closePreview}
              >
                Cerrar
              </button>
            </div>
            {previewError ? (
              <p className="form-error" role="alert">
                {previewError}
              </p>
            ) : isPreviewingFile ? (
              <p className="project-document-preview-status" role="status">
                <LoaderCircle
                  className="spin"
                  size={18}
                  aria-hidden="true"
                />
                Cargando documento…
              </p>
            ) : previewUrl &&
              previewedFile.mimeType.toLowerCase() === 'application/pdf' ? (
              <iframe
                title={`Vista previa de ${previewedFile.fileName}`}
                src={`${previewUrl}#view=FitH&zoom=125`}
              />
            ) : previewUrl &&
              previewedFile.mimeType.toLowerCase().startsWith('image/') ? (
              <img
                src={previewUrl}
                alt={`Vista previa de ${previewedFile.fileName}`}
              />
            ) : (
              <div className="project-document-preview-empty">
                <FileText size={24} aria-hidden="true" />
                <p>
                  Este formato no se puede mostrar en el navegador. Descárgalo
                  para abrirlo.
                </p>
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={isWorking}
                  onClick={() =>
                    onDownload(previewedFile.id, previewedFile.fileName)
                  }
                >
                  <Download size={16} aria-hidden="true" />
                  Descargar archivo
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  )
}
