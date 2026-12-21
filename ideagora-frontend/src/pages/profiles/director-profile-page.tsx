import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  FileBadge,
  Send,
} from 'lucide-react'
import { getApiErrorMessage } from '../../shared/api/api-client'
import { directorProfileApi } from '../../features/profiles'
import {
  firstIncompleteStep,
  hasPartialAcademicDegree,
  hasPartialWorkExperience,
  hasInvalidAcademicYear,
  toFormValues,
  toProfileDraft,
} from '../../features/profiles'
import {
  DirectorProfileWorkflowError,
  saveDirectorProfileUseCase,
  submitDirectorApplicationUseCase,
} from '../../features/profiles'
import {
  DirectorProfileStepFields,
} from '../../features/profiles'
import { DirectorProfileOverview } from '../../features/profiles'
import { profileSteps } from '../../features/profiles'
import {
  directorProfileSchema,
  type DirectorProfileFormValues,
} from '../../features/profiles'
import type {
  DirectorAcademicDegree,
  DirectorProfile,
  DirectorWorkExperience,
} from '../../features/profiles'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { ToastNotification } from '../../shared/ui/toast-notification'
import { UserLayout } from '../../widgets/layout'
import type { AuthenticatedUser } from '../../entities/user'

interface DirectorProfilePageProps {
  user: AuthenticatedUser
  directorName: string
  onBack: () => void
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

const emptyValues: DirectorProfileFormValues = {
  summary: '',
  externalLinksText: '',
}

const emptyAcademicDegree: DirectorAcademicDegree = {
  title: '',
  institution: '',
  year: '',
}

const emptyWorkExperience: DirectorWorkExperience = {
  position: '',
  institution: '',
  period: '',
  description: '',
}

const maxDocumentSizeBytes = 10 * 1024 * 1024

function isValidPdf(file: File): boolean {
  return (
    file.size <= maxDocumentSizeBytes &&
    file.type === 'application/pdf' &&
    file.name.toLowerCase().endsWith('.pdf')
  )
}

function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

const validationLabels = {
  DRAFT: 'Solicitud sin enviar',
  PENDING: 'Pendiente de validación',
  APPROVED: 'Validada',
  REJECTED: 'Requiere cambios',
} as const

export function DirectorProfilePage({
  user,
  directorName,
  onBack,
  onNavigate,
  onLogout,
}: DirectorProfilePageProps) {
  const isApplication = user.role === 'STUDENT'
  const currentPath = isApplication
    ? '/perfil/ascender-director'
    : '/director/profile'
  const [profile, setProfile] = useState<DirectorProfile | null>(null)
  const [specializations, setSpecializations] = useState<string[]>([''])
  const [academicDegrees, setAcademicDegrees] =
    useState<DirectorAcademicDegree[]>([{ ...emptyAcademicDegree }])
  const [workExperience, setWorkExperience] =
    useState<DirectorWorkExperience[]>([{ ...emptyWorkExperience }])
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [activeStep, setActiveStep] = useState(0)
  const [maxStep, setMaxStep] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [previewingId, setPreviewingId] = useState<string | null>(null)
  const [previewDocument, setPreviewDocument] = useState<{
    id: string
    url: string
  } | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [stepError, setStepError] = useState('')
  const [fileInputKey, setFileInputKey] = useState(0)
  const previewUrlRef = useRef<string | null>(null)
  const isApprovedDirector =
    !isApplication && profile?.validationStatus === 'APPROVED'
  const form = useForm<DirectorProfileFormValues>({
    resolver: zodResolver(directorProfileSchema),
    defaultValues: emptyValues,
    mode: 'onTouched',
  })
  const summaryLength = useWatch({
    control: form.control,
    name: 'summary',
  }).length
  const progressPercent = Math.round(
    ((activeStep + 1) / profileSteps.length) * 100,
  )

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    },
    [],
  )

  useEffect(() => {
    let active = true
    void directorProfileApi
      .get()
      .then((result) => {
        if (!active) return
        setProfile(result)
        if (result) {
          form.reset(toFormValues(result))
          setSpecializations(
            result.specializations.length ? result.specializations : [''],
          )
          setAcademicDegrees(
            result.academicDegrees.length
              ? result.academicDegrees
              : [{ ...emptyAcademicDegree }],
          )
          setWorkExperience(
            result.workExperience.length
              ? result.workExperience
              : [{ ...emptyWorkExperience }],
          )
        }
        const startStep = firstIncompleteStep(result)
        setActiveStep(startStep)
        setMaxStep(startStep)
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            getApiErrorMessage(error, 'No se pudo cargar tu hoja de vida.'),
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [form])

  const continueStep = async () => {
    setStepError('')
    setErrorMessage('')

    if (activeStep === 0 && !(await form.trigger('summary'))) return

    if (activeStep === 1) {
      if (hasInvalidAcademicYear(academicDegrees)) {
        setStepError(
          'Selecciona una fecha de graduación válida, no posterior al año actual.',
        )
        return
      }
      if (!specializations.some((item) => item.trim())) {
        setStepError('Agrega al menos un área de especialización.')
        return
      }
      if (hasPartialAcademicDegree(academicDegrees)) {
        setStepError('Completa el título y la institución o elimina el campo.')
        return
      }
      if (
        !academicDegrees.some(
          (item) => item.title.trim() && item.institution.trim(),
        )
      ) {
        setStepError('Agrega al menos un título académico.')
        return
      }
    }

    if (activeStep === 2) {
      if (hasPartialWorkExperience(workExperience)) {
        setStepError('Completa el cargo y la institución o elimina el campo.')
        return
      }
      if (
        !workExperience.some(
          (item) => item.position.trim() && item.institution.trim(),
        )
      ) {
        setStepError('Agrega al menos una experiencia laboral.')
        return
      }
      if (!isApplication && !(await form.trigger('externalLinksText'))) return
    }

    const nextStep = Math.min(activeStep + 1, profileSteps.length - 1)
    setActiveStep(nextStep)
    setMaxStep((current) => Math.max(current, nextStep))
  }

  const chooseStep = (step: number) => {
    if (step > maxStep) return
    setStepError('')
    setErrorMessage('')
    setActiveStep(step)
  }

  const updateSpecialization = (index: number, value: string) => {
    setSpecializations((current) =>
      current.map((item, row) => (row === index ? value : item)),
    )
  }

  const updateAcademicDegree = (
    index: number,
    field: keyof DirectorAcademicDegree,
    value: string,
  ) => {
    setAcademicDegrees((current) =>
      current.map((item, row) =>
        row === index ? { ...item, [field]: value } : item,
      ),
    )
  }

  const updateExperience = (
    index: number,
    field: keyof DirectorWorkExperience,
    value: string,
  ) => {
    setWorkExperience((current) =>
      current.map((item, row) =>
        row === index ? { ...item, [field]: value } : item,
      ),
    )
  }

  const selectDocuments = (files: FileList | null) => {
    const selected = Array.from(files ?? [])
    if (!selected.length) return

    setSuccessMessage('')
    const validFiles = selected.filter(isValidPdf)
    setSelectedFiles((current) => [...current, ...validFiles])
    setErrorMessage(
      validFiles.length === selected.length
        ? ''
        : 'Los archivos deben ser PDF válidos de máximo 10 MB. Los archivos inválidos no se agregaron.',
    )
  }

  const replaceSelectedDocument = (index: number, file: File) => {
    if (!isValidPdf(file)) {
      setErrorMessage(
        'El archivo debe ser un PDF válido de máximo 10 MB. Se conservó el archivo anterior.',
      )
      return
    }

    setErrorMessage('')
    setSelectedFiles((current) =>
      current.map((selected, row) => (row === index ? file : selected)),
    )
  }

  const submitProfile = form.handleSubmit(async (values) => {
    const draft = toProfileDraft(
      values,
      specializations,
      academicDegrees,
      workExperience,
    )
    if (hasPartialAcademicDegree(academicDegrees)) {
      setActiveStep(1)
      setMaxStep((current) => Math.max(current, 1))
      setStepError('Completa el título y la institución o elimina el campo.')
      return
    }
    if (hasInvalidAcademicYear(academicDegrees)) {
      setActiveStep(1)
      setMaxStep((current) => Math.max(current, 1))
      setStepError(
        'Selecciona una fecha de graduación válida, no posterior al año actual.',
      )
      return
    }
    if (!draft.specializations.length || !draft.academicDegrees.length) {
      setActiveStep(1)
      setMaxStep((current) => Math.max(current, 1))
      setStepError('Completa tus áreas de especialización y títulos académicos.')
      return
    }
    if (hasPartialWorkExperience(workExperience)) {
      setActiveStep(2)
      setMaxStep((current) => Math.max(current, 2))
      setStepError('Completa el cargo y la institución o elimina el campo.')
      return
    }
    if (!draft.workExperience.length) {
      setActiveStep(2)
      setMaxStep((current) => Math.max(current, 2))
      setStepError('Agrega al menos una experiencia laboral para continuar.')
      return
    }
    if (
      selectedFiles.some((file) => !isValidPdf(file))
    ) {
      setErrorMessage(
        'Selecciona documentos PDF válidos de máximo 10 MB cada uno.',
      )
      return
    }
    if (
      isApplication &&
      !selectedFiles.length &&
      !profile?.documents.length
    ) {
      setErrorMessage('Adjunta al menos un documento de respaldo.')
      return
    }

    setErrorMessage('')
    setStepError('')
    setSuccessMessage('')
    setIsSaving(true)
    try {
      await saveDirectorProfileUseCase({
        gateway: directorProfileApi,
        draft,
        files: selectedFiles,
        onProfileSaved: (saved) => {
          setProfile(saved)
          form.reset(toFormValues(saved))
          setMaxStep(profileSteps.length - 1)
        },
        onDocumentUploaded: (file, updated) => {
          setProfile(updated)
          setSelectedFiles((current) =>
            current.filter((selected) => selected !== file),
          )
        },
      })
      if (selectedFiles.length) {
        setFileInputKey((current) => current + 1)
      }
    } catch (error) {
      const message = getApiErrorMessage(
        error instanceof DirectorProfileWorkflowError
          ? error.originalError
          : error,
        'No se pudo guardar la hoja de vida.',
      )
      setErrorMessage(
        error instanceof DirectorProfileWorkflowError &&
          error.step === 'upload'
          ? `La información se guardó, pero no se pudieron adjuntar todos los documentos. ${message}`
          : message,
      )
      setIsSaving(false)
      return
    }

    if (isApplication) {
      try {
        const submittedProfile =
          await submitDirectorApplicationUseCase(directorProfileApi)
        setProfile(submittedProfile)
        setSuccessMessage(
          'Tu solicitud fue enviada al administrador de tu universidad.',
        )
      } catch (error) {
        setErrorMessage(
          getApiErrorMessage(
            error instanceof DirectorProfileWorkflowError
              ? error.originalError
              : error,
            'No se pudo enviar la solicitud.',
          ),
        )
        setIsSaving(false)
        return
      }
    } else {
      setSuccessMessage(
        'Tu hoja de vida fue enviada. El administrador de tu institución la revisará.',
      )
    }
    setIsSaving(false)
  }, (errors) => {
    if (errors.summary) {
      setActiveStep(0)
      setStepError(errors.summary.message ?? 'Completa tu resumen profesional.')
    } else if (errors.externalLinksText) {
      setActiveStep(2)
      setStepError(
        errors.externalLinksText.message ??
          'Revisa que tus enlaces sean direcciones HTTP o HTTPS válidas.',
      )
    }
  })

  const download = async (documentId: string, fileName: string) => {
    setErrorMessage('')
    setDownloadingId(documentId)
    try {
      downloadBlob(
        await directorProfileApi.downloadDocument(documentId),
        fileName,
      )
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No se pudo descargar el documento.'),
      )
    } finally {
      setDownloadingId(null)
    }
  }

  const closePreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewDocument(null)
  }

  const preview = async (documentId: string, fileName: string) => {
    if (previewDocument?.id === documentId) {
      closePreview()
      return
    }

    setErrorMessage('')
    setPreviewingId(documentId)
    try {
      const blob = await directorProfileApi.downloadDocument(documentId)
      const url = URL.createObjectURL(blob)
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
      previewUrlRef.current = url
      setPreviewDocument({ id: documentId, url })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, `No se pudo previsualizar ${fileName}.`),
      )
    } finally {
      setPreviewingId(null)
    }
  }

  if (isLoading) {
    return (
      <UserLayout
        currentPath={currentPath}
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <main className="profile-wizard-page">
          <p className="profile-loading" role="status">
            Preparando tu espacio profesional…
          </p>
        </main>
      </UserLayout>
    )
  }

  return (
    <UserLayout
      currentPath={currentPath}
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
    <main className="profile-wizard-page">
      <header className="page-header profile-wizard-header">
        <div>
          <div className="profile-wizard-header-topline">
            <button
              className="profile-back-link"
              type="button"
              onClick={onBack}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              {isApplication ? 'Volver a mi perfil' : 'Volver a explorar'}
            </button>
            <p className="eyebrow">
              {isApplication
                ? 'Solicitud de ascenso'
                : `Espacio profesional · ${directorName}`}
            </p>
          </div>
          <h1>
            {isApplication
              ? ''
              : isApprovedDirector
                ? 'Mi hoja de vida profesional'
                : 'Tu hoja de vida, paso a paso'}
          </h1>
          {!isApplication && !isApprovedDirector && (
            <p>
              Organiza tu trayectoria y envíala al administrador de tu
              institución para validación.
            </p>
          )}
          {isApprovedDirector && (
            <p>Consulta tu trayectoria profesional y los documentos que respaldan tu perfil.</p>
          )}
        </div>
      </header>

      <ToastNotification
        errorMessage={errorMessage}
        successMessage={successMessage}
        onClose={() => {
          setErrorMessage('')
          setSuccessMessage('')
        }}
      />

      {profile && (
        <section className="profile-review-status" aria-live="polite">
          <span className="profile-review-status-icon">
            {profile.validationStatus === 'APPROVED' ? (
              <BadgeCheck size={20} aria-hidden="true" />
            ) : (
              <FileBadge size={20} aria-hidden="true" />
            )}
          </span>
          <div>
            <span className="section-eyebrow">Estado de tu perfil</span>
            <strong>{validationLabels[profile.validationStatus]}</strong>
            <p>
              {profile.validationStatus === 'DRAFT'
                ? 'Completa los pasos y envía tu solicitud.'
                : profile.validationStatus === 'PENDING'
                ? 'Tu información está en la cola de revisión de tu institución.'
                : profile.validationStatus === 'APPROVED'
                  ? 'Tu perfil profesional fue validado.'
                  : 'Revisa la observación y actualiza la información necesaria.'}
            </p>
            {profile.rejectionReason && (
              <p className="profile-rejection-note">
                Observación: {profile.rejectionReason}
              </p>
            )}
          </div>
        </section>
      )}

      {isApprovedDirector ? (
        <DirectorProfileOverview
          profile={profile}
          previewDocumentId={previewDocument?.id ?? null}
          previewUrl={previewDocument?.url ?? null}
          previewingId={previewingId}
          downloadingId={downloadingId}
          onPreview={(documentId, fileName) =>
            void preview(documentId, fileName)
          }
          onDownload={(documentId, fileName) =>
            void download(documentId, fileName)
          }
        />
      ) : (
      <section className="profile-wizard-card">
        <div className="profile-stepper-heading">
          <div>
            <span className="section-eyebrow">
              {isApplication ? 'Completa tu solicitud' : 'Tu progreso'}
            </span>
            <h2>Paso {activeStep + 1} de {profileSteps.length}</h2>
          </div>
          <div
            className="profile-progress-halo"
            role="progressbar"
            aria-label="Progreso de la hoja de vida"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
          >
            <svg viewBox="0 0 52 52" aria-hidden="true">
              <circle className="profile-progress-track" cx="26" cy="26" r="22" />
              <circle
                className="profile-progress-value"
                cx="26"
                cy="26"
                r="22"
                strokeDasharray={`${(2 * Math.PI * 22 * progressPercent) / 100} ${2 * Math.PI * 22}`}
                transform="rotate(-90 26 26)"
              />
            </svg>
            <span>{progressPercent}%</span>
          </div>
        </div>
        <nav
          className="profile-stepper-nav"
          aria-label={
            isApplication ? 'Etapas de la solicitud' : 'Etapas de tu hoja de vida'
          }
        >
          <ol className="profile-step-list">
            {profileSteps.map(({ title, icon: Icon }, index) => (
              <li
                className={[
                  index === activeStep ? 'is-current' : '',
                  index < activeStep ? 'is-complete' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                key={title}
              >
                <button
                  type="button"
                  onClick={() => chooseStep(index)}
                  disabled={index > maxStep}
                  aria-current={index === activeStep ? 'step' : undefined}
                  aria-label={`Paso ${index + 1}: ${title}`}
                >
                  <span className="profile-step-icon">
                    {index < activeStep ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Icon size={16} aria-hidden="true" />
                    )}
                  </span>
                  <span>{title}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <form className="profile-step-form" onSubmit={submitProfile} noValidate>
          <DirectorProfileStepFields
            activeStep={activeStep}
            academicDegrees={academicDegrees}
            downloadingId={downloadingId}
            fileInputKey={fileInputKey}
            form={form}
            isApplication={isApplication}
            profile={profile}
            selectedFiles={selectedFiles}
            specializations={specializations}
            stepError={stepError}
            summaryLength={summaryLength}
            workExperience={workExperience}
            onAddAcademicDegree={() => setAcademicDegrees((current) => [...current, { ...emptyAcademicDegree }])}
            onAddSpecialization={() => setSpecializations((current) => [...current, ''])}
            onAddWorkExperience={() => setWorkExperience((current) => [...current, { ...emptyWorkExperience }])}
            onDownload={(documentId, fileName) => void download(documentId, fileName)}
            onRemoveAcademicDegree={(index) => setAcademicDegrees((current) => current.filter((_, row) => row !== index))}
            onRemoveSelectedDocument={(index) =>
              setSelectedFiles((current) =>
                current.filter((_, row) => row !== index),
              )
            }
            onRemoveSpecialization={(index) => setSpecializations((current) => current.filter((_, row) => row !== index))}
            onRemoveWorkExperience={(index) => setWorkExperience((current) => current.filter((_, row) => row !== index))}
            onReplaceSelectedDocument={replaceSelectedDocument}
            onSelectDocuments={selectDocuments}
            onUpdateAcademicDegree={updateAcademicDegree}
            onUpdateSpecialization={updateSpecialization}
            onUpdateWorkExperience={updateExperience}
          />
          <div className="profile-step-actions">
            <button
              className="button button-outline"
              type="button"
              onClick={() => chooseStep(activeStep - 1)}
              disabled={activeStep === 0 || isSaving}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Anterior
            </button>
            {activeStep < profileSteps.length - 1 ? (
              <button
                className="button button-primary"
                type="button"
                onClick={() => void continueStep()}
              >
                Continuar
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button
                className="button button-primary"
                type="submit"
                disabled={isSaving}
              >
                <Send size={16} aria-hidden="true" />
                {isSaving
                  ? 'Enviando…'
                  : isApplication
                    ? 'Enviar petición'
                    : profile
                    ? 'Guardar y enviar a revisión'
                    : 'Enviar a validación'}
              </button>
            )}
          </div>
        </form>
      </section>
      )}
    </main>
    </UserLayout>
  )
}
