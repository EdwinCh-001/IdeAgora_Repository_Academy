import { useEffect, useState } from 'react'
import { Check, LoaderCircle, Mail, X } from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../api/projects-api'
import type { ProjectInvitation } from '../types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { UserLayout } from '../../../shared/ui/user-layout'

interface InvitationsPageProps {
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

export function InvitationsPage({
  user,
  onNavigate,
  onLogout,
}: InvitationsPageProps) {
  const [reloadVersion, setReloadVersion] = useState(0)
  const [result, setResult] = useState<{
    version: number
    invitations: ProjectInvitation[]
    error: string
  } | null>(null)
  const [pendingId, setPendingId] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const loading = result?.version !== reloadVersion
  const invitations = loading ? [] : result?.invitations ?? []
  const loadError = loading ? '' : result?.error ?? ''

  useEffect(() => {
    let active = true
    void projectsApi
      .listInvitations()
      .then((items) => {
        if (active) {
          setResult({ version: reloadVersion, invitations: items, error: '' })
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setResult({
            version: reloadVersion,
            invitations: [],
            error: getApiErrorMessage(
              error,
              'No se pudieron cargar tus invitaciones.',
            ),
          })
        }
      })
    return () => {
      active = false
    }
  }, [reloadVersion])

  const respond = async (
    invitation: ProjectInvitation,
    decision: 'ACCEPT' | 'REJECT',
  ) => {
    setPendingId(invitation.id)
    setActionError('')
    setSuccessMessage('')
    try {
      await projectsApi.respondToInvitation(invitation.id, decision)
      setSuccessMessage(
        decision === 'ACCEPT'
          ? 'Aceptaste la invitación al proyecto.'
          : 'Rechazaste la invitación al proyecto.',
      )
      setReloadVersion((version) => version + 1)
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, 'No se pudo responder a la invitación.'),
      )
    } finally {
      setPendingId('')
    }
  }

  return (
    <UserLayout
      currentPath="/invitaciones"
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <section className="my-projects-page page-container">
        <header className="projects-page-heading">
          <div>
            <span className="section-eyebrow">Colaboración</span>
            <h1>Invitaciones</h1>
            <p>Responde a las invitaciones para colaborar en proyectos.</p>
          </div>
        </header>

        {loading ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={22} aria-hidden="true" />
            Cargando invitaciones…
          </div>
        ) : loadError ? (
          <div className="explore-empty-state" role="alert">
            <h2>No se pudieron cargar tus invitaciones</h2>
            <p>{loadError}</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => setReloadVersion((version) => version + 1)}
            >
              Reintentar
            </button>
          </div>
        ) : invitations.length === 0 ? (
          <div className="explore-empty-state">
            <span className="explore-empty-icon">
              <Mail size={25} aria-hidden="true" />
            </span>
            <h2>No tienes invitaciones pendientes</h2>
            <p>Cuando te inviten a un proyecto, podrás responder aquí.</p>
          </div>
        ) : (
          <div className="my-project-list">
            {invitations.map((invitation) => {
              const isPending = invitation.status === 'PENDING'
              return (
                <article className="my-project-card" key={invitation.id}>
                  <div className="my-project-copy">
                    <span
                      className={`project-status-badge is-${invitation.status.toLowerCase()}`}
                    >
                      {invitation.status === 'PENDING'
                        ? 'Pendiente'
                        : invitation.status === 'ACCEPTED'
                          ? 'Aceptada'
                          : 'Rechazada'}
                    </span>
                    <h2>{invitation.projectTitle}</h2>
                    <p>
                      {invitation.invitedBy.firstName}{' '}
                      {invitation.invitedBy.lastName} te invita como{' '}
                      {invitation.role === 'DIRECTOR'
                        ? 'director/a'
                        : 'colaborador/a'}
                      .
                    </p>
                  </div>
                  {isPending && (
                    <div className="my-project-actions">
                      <button
                        className="button button-secondary"
                        type="button"
                        disabled={pendingId === invitation.id}
                        onClick={() => void respond(invitation, 'REJECT')}
                      >
                        <X size={16} aria-hidden="true" />
                        Rechazar
                      </button>
                      <button
                        className="button button-primary"
                        type="button"
                        disabled={pendingId === invitation.id}
                        onClick={() => void respond(invitation, 'ACCEPT')}
                      >
                        {pendingId === invitation.id ? (
                          <LoaderCircle
                            className="spin"
                            size={16}
                            aria-hidden="true"
                          />
                        ) : (
                          <Check size={16} aria-hidden="true" />
                        )}
                        Aceptar
                      </button>
                    </div>
                  )}
                  {invitation.status === 'ACCEPTED' && (
                    <div className="my-project-actions">
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() =>
                          onNavigate(`/mis-proyectos/${invitation.projectId}`)
                        }
                      >
                        Abrir proyecto
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      {(actionError || successMessage) && (
        <NotificationModal
          errorMessage={actionError}
          successMessage={successMessage}
          onClose={() => {
            setActionError('')
            setSuccessMessage('')
          }}
        />
      )}
    </UserLayout>
  )
}
