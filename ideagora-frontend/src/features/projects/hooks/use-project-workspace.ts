import type { FormEvent } from 'react'
import { useEffect, useState } from 'react'
import { projectsApi } from '../api/projects-api'
import type {
  ProjectDetail,
  ProjectActivityEvent,
  ProjectFeedback,
  ProjectFeedbackCategory,
  ProjectFile,
  ProjectInvitation,
  ProjectReview,
} from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { useConfirmation } from '../../../shared/ui/use-confirmation'

interface Resource<T> {
  key: string
  data: T
  error: string
}

export function useProjectWorkspace(projectId: string, userId: string) {
  const confirm = useConfirmation()
  const [reloadVersion, setReloadVersion] = useState(0)
  const requestKey = `${projectId}:${reloadVersion}`
  const [projectState, setProjectState] =
    useState<Resource<ProjectDetail | null> | null>(null)
  const [invitationState, setInvitationState] = useState<Resource<
    ProjectInvitation[]
  > | null>(null)
  const [feedbackState, setFeedbackState] = useState<Resource<
    ProjectFeedback[]
  > | null>(null)
  const [reviewState, setReviewState] = useState<Resource<
    ProjectReview[]
  > | null>(null)
  const [activityState, setActivityState] = useState<Resource<
    ProjectActivityEvent[]
  > | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'COLLABORATOR' | 'DIRECTOR'>(
    'COLLABORATOR',
  )
  const [feedbackCategory, setFeedbackCategory] =
    useState<ProjectFeedbackCategory>('CONTENT')
  const [feedbackBody, setFeedbackBody] = useState('')
  const [reviewDecision, setReviewDecision] =
    useState<ProjectReview['decision']>('APPROVED')
  const [reviewComments, setReviewComments] = useState('')
  const [fileDescription, setFileDescription] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [fileInputVersion, setFileInputVersion] = useState(0)
  const [openVersionsFor, setOpenVersionsFor] = useState<string | null>(null)
  const [fileVersions, setFileVersions] = useState<
    Record<string, { items: ProjectFile[]; error: string }>
  >({})
  const [isWorking, setIsWorking] = useState(false)
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const isLoading = projectState?.key !== requestKey
  const project = isLoading ? null : (projectState?.data ?? null)
  const projectError = isLoading ? '' : (projectState?.error ?? '')
  const isOwner = project?.owner.id === userId
  const canManageFiles = project
    ? (isOwner || project.members.some((member) => member.userId === userId)) &&
      (project.status === 'DRAFT' || project.status === 'CHANGES_REQUESTED')
    : false
  const invitations =
    isOwner && invitationState?.key === requestKey ? invitationState.data : []
  const invitationError =
    isOwner && invitationState?.key === requestKey ? invitationState.error : ''
  const feedback = feedbackState?.key === requestKey ? feedbackState.data : []
  const feedbackError =
    feedbackState?.key === requestKey ? feedbackState.error : ''
  const reviews = reviewState?.key === requestKey ? reviewState.data : []
  const reviewError = reviewState?.key === requestKey ? reviewState.error : ''
  const activity = activityState?.key === requestKey ? activityState.data : []
  const activityLoading = activityState?.key !== requestKey
  const activityError =
    activityState?.key === requestKey ? activityState.error : ''

  useEffect(() => {
    let active = true
    void projectsApi
      .getMine(projectId)
      .then((data) => {
        if (active) setProjectState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setProjectState({
            key: requestKey,
            data: null,
            error: getApiErrorMessage(
              error,
              'No se pudo cargar el espacio del proyecto.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  useEffect(() => {
    if (!project || project.owner.id !== userId) return

    let active = true
    void projectsApi
      .listProjectInvitations(projectId)
      .then((data) => {
        if (active) setInvitationState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setInvitationState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar las invitaciones.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [project, projectId, requestKey, userId])

  useEffect(() => {
    let active = true
    void projectsApi
      .listFeedback(projectId)
      .then((data) => {
        if (active) setFeedbackState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setFeedbackState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(
              error,
              'No se pudo cargar la retroalimentación.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  useEffect(() => {
    let active = true
    void projectsApi
      .listReviews(projectId)
      .then((data) => {
        if (active) setReviewState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setReviewState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(error, 'No se pudo cargar la revisión.'),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  useEffect(() => {
    let active = true
    void projectsApi
      .listActivity(projectId)
      .then((data) => {
        if (active) setActivityState({ key: requestKey, data, error: '' })
      })
      .catch((error: unknown) => {
        if (active) {
          setActivityState({
            key: requestKey,
            data: [],
            error: getApiErrorMessage(
              error,
              'No se pudo cargar el historial del proyecto.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [projectId, requestKey])

  const runAction = async (
    action: () => Promise<unknown>,
    message: string,
  ): Promise<boolean> => {
    setIsWorking(true)
    setActionError('')
    setSuccessMessage('')
    try {
      await action()
      setSuccessMessage(message)
      setReloadVersion((version) => version + 1)
      return true
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo completar la acción.'),
      )
      return false
    } finally {
      setIsWorking(false)
    }
  }

  const invite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const sent = await runAction(
      () => projectsApi.invite(projectId, inviteEmail, inviteRole),
      'La invitación se envió correctamente.',
    )
    if (sent) {
      setInviteEmail('')
      return true
    }
    return false
  }

  const addFeedback = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const added = await runAction(
      () =>
        projectsApi.addFeedback(
          projectId,
          feedbackCategory,
          feedbackBody.trim(),
        ),
      'La retroalimentación se agregó al proyecto.',
    )
    if (added) setFeedbackBody('')
  }

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const submitted = await runAction(
      () =>
        projectsApi.submitReview(
          projectId,
          reviewDecision,
          reviewComments.trim(),
        ),
      'La decisión de revisión se registró.',
    )
    if (submitted) setReviewComments('')
  }

  const uploadFile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedFile) {
      setActionError('Selecciona un archivo antes de cargarlo.')
      return
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setActionError('El archivo no puede superar los 10 MB.')
      return
    }
    const uploaded = await runAction(
      () => projectsApi.uploadFile(projectId, selectedFile, fileDescription),
      'El archivo se cargó al proyecto.',
    )
    if (uploaded) {
      setSelectedFile(null)
      setFileDescription('')
      setFileInputVersion((version) => version + 1)
    }
  }

  const replaceFileVersion = async (
    fileId: string,
    file: File,
    description: string,
  ): Promise<boolean> => {
    if (file.size > 10 * 1024 * 1024) {
      setActionError('El archivo no puede superar los 10 MB.')
      return false
    }
    return runAction(
      () => projectsApi.uploadFileVersion(projectId, fileId, file, description),
      'Se cargó una nueva versión del archivo.',
    )
  }

  const removeFile = async (
    fileId: string,
    fileName: string,
  ): Promise<boolean> => {
    const accepted = await confirm({
      title: 'Eliminar archivo',
      description: `Se eliminará “${fileName}” y todo su historial de versiones. Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar archivo',
      destructive: true,
    })
    if (!accepted) return false

    const removed = await runAction(
      () => projectsApi.removeFile(projectId, fileId),
      'Se eliminó el archivo y sus versiones.',
    )
    if (!removed) setReloadVersion((version) => version + 1)
    return removed
  }

  const downloadFile = async (fileId: string, fileName: string) => {
    setIsWorking(true)
    setActionError('')
    try {
      const file = await projectsApi.downloadPrivateFile(projectId, fileId)
      downloadBlob(file, fileName)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo descargar el archivo.'),
      )
    } finally {
      setIsWorking(false)
    }
  }

  const toggleFileVersions = async (fileId: string) => {
    if (openVersionsFor === fileId) {
      setOpenVersionsFor(null)
      return
    }
    setOpenVersionsFor(fileId)
    if (fileVersions[fileId]) return

    try {
      const versions = await projectsApi.listFileVersions(projectId, fileId)
      setFileVersions((current) => ({
        ...current,
        [fileId]: { items: versions, error: '' },
      }))
    } catch (error) {
      setFileVersions((current) => ({
        ...current,
        [fileId]: {
          items: [],
          error: getApiErrorMessage(
            error,
            'No se pudo cargar el historial de versiones.',
          ),
        },
      }))
    }
  }

  const cancelInvitation = async (invitationId: string) => {
    await runAction(
      () => projectsApi.cancelInvitation(projectId, invitationId),
      'La invitación pendiente se canceló.',
    )
  }

  const removeMember = async (memberId: string) => {
    const accepted = await confirm({
      title: 'Quitar integrante',
      description: '¿Quitar a esta persona del proyecto?',
      confirmLabel: 'Quitar integrante',
      destructive: true,
    })
    if (!accepted) return
    await runAction(
      () => projectsApi.removeMember(projectId, memberId),
      'Se actualizó el equipo del proyecto.',
    )
  }

  function downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return {
    activity,
    activityError,
    activityLoading,
    actionError,
    addFeedback,
    canManageFiles,
    cancelInvitation,
    downloadFile,
    feedback,
    feedbackBody,
    feedbackCategory,
    feedbackError,
    fileDescription,
    fileInputVersion,
    fileVersions,
    invitations,
    invitationError,
    invite,
    inviteEmail,
    inviteRole,
    isLoading,
    isOwner,
    isWorking,
    openVersionsFor,
    project,
    projectError,
    removeFile,
    removeMember,
    replaceFileVersion,
    reviewComments,
    reviewDecision,
    reviewError,
    reviews,
    runAction,
    selectedFile,
    setActionError,
    setFeedbackBody,
    setFeedbackCategory,
    setFileDescription,
    setInviteEmail,
    setInviteRole,
    setReviewComments,
    setReviewDecision,
    setSelectedFile,
    setSuccessMessage,
    submitReview,
    successMessage,
    toggleFileVersions,
    uploadFile,
  }
}

export function formatProjectDate(value: string): string {
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function formatProjectFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
