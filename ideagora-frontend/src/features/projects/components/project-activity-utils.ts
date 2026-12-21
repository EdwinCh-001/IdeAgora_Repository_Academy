import type { ProjectActivityEvent } from '../types/project-types'

const activityLabels: Record<string, string> = {
  PROJECT_CREATED: 'Creó el proyecto',
  PROJECT_UPDATED: 'Actualizó la información',
  PROJECT_SUBMITTED: 'Envió el proyecto a revisión',
  PROJECT_PUBLISHED: 'Publicó el proyecto',
  PROJECT_HIDDEN: 'Ocultó el proyecto',
  PROJECT_FILE_UPLOADED: 'Agregó un archivo',
  PROJECT_FILE_VERSION_CREATED: 'Actualizó un archivo',
  PROJECT_FEEDBACK_ADDED: 'Agregó una observación',
  PROJECT_REVIEW_RECORDED: 'Registró una revisión',
  PROJECT_INVITATION_CREATED: 'Envió una invitación',
  PROJECT_INVITATION_CANCELLED: 'Canceló una invitación',
  PROJECT_MEMBER_REMOVED: 'Actualizó el equipo',
}

const contributionActions = new Set([
  'PROJECT_CREATED',
  'PROJECT_UPDATED',
  'PROJECT_SUBMITTED',
  'PROJECT_PUBLISHED',
  'PROJECT_HIDDEN',
  'PROJECT_FILE_UPLOADED',
  'PROJECT_FILE_VERSION_CREATED',
  'PROJECT_FEEDBACK_ADDED',
  'PROJECT_REVIEW_RECORDED',
  'PROJECT_INVITATION_CREATED',
  'PROJECT_MEMBER_REMOVED',
])

export function getProjectActivityLabel(action: string): string {
  return (
    activityLabels[action] ??
    action
      .replace(/^PROJECT_/, '')
      .replace(/_/g, ' ')
      .toLowerCase()
  )
}

export function isProjectContribution(event: ProjectActivityEvent): boolean {
  return contributionActions.has(event.action)
}
