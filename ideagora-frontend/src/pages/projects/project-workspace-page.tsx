import { useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  LoaderCircle,
  Send,
  UserPlus,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../entities/user'
import { projectsApi } from '../../features/projects'
import { useProjectWorkspace } from '../../features/projects'
import { ProjectWorkspaceActivity } from '../../features/projects'
import { ProjectWorkspaceFileBrowser } from '../../features/projects'
import { ProjectWorkspaceInsights } from '../../features/projects'
import { ProjectWorkspaceOverview } from '../../features/projects'
import { CenteredModal } from '../../shared/ui/centered-modal'
import { ToastNotification } from '../../shared/ui/toast-notification'
import { UserLayout } from '../../widgets/layout'

interface ProjectWorkspacePageProps {
  projectId: string
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

type WorkspaceSection = 'overview' | 'work' | 'team' | 'activity' | 'insights'

export function ProjectWorkspacePage({
  projectId,
  user,
  onNavigate,
  onLogout,
}: ProjectWorkspacePageProps) {
  const {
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
  } = useProjectWorkspace(projectId, user.id)
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>('work')
  const [isInviteOpen, setIsInviteOpen] = useState(false)

  if (isLoading) {
    return (
      <UserLayout
        currentPath="/mis-proyectos"
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <div className="project-detail-status" role="status">
          <LoaderCircle className="spin" size={22} aria-hidden="true" />
          Cargando espacio del proyecto…
        </div>
      </UserLayout>
    )
  }

  if (projectError || !project) {
    return (
      <UserLayout
        currentPath="/mis-proyectos"
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      >
        <section className="my-projects-page page-container">
          <div className="explore-empty-state" role="alert">
            <h1>Proyecto no disponible</h1>
            <p>
              {projectError ||
                'No tienes acceso a este proyecto o ya no existe.'}
            </p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => onNavigate('/mis-proyectos')}
            >
              Volver a mis proyectos
            </button>
          </div>
        </section>
      </UserLayout>
    )
  }

  const isAssignedDirector = project.directorId === user.id
  const canReview =
    user.role === 'DIRECTOR' &&
    isAssignedDirector &&
    project.status === 'IN_REVIEW'
  const feedbackLabel = isAssignedDirector ? 'Retroalimentar' : 'Observaciones'
  const statusLabel =
    {
      DRAFT: 'Borrador',
      IN_REVIEW: 'En revisión',
      CHANGES_REQUESTED: 'Requiere correcciones',
      APPROVED: 'Aprobado',
      REJECTED: 'Rechazado',
      PUBLISHED: 'Publicado',
      HIDDEN: 'Oculto',
    }[project.status] ?? project.status

  const handleInviteSubmit = async (event: FormEvent<HTMLFormElement>) => {
    if (await invite(event)) setIsInviteOpen(false)
  }

  return (
    <UserLayout
      currentPath="/mis-proyectos"
      user={user}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <section className="project-workspace page-container">
        <button
          className="project-workspace-back"
          type="button"
          onClick={() => onNavigate('/mis-proyectos')}
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Mis proyectos
        </button>

        <header className="project-workspace-header">
          <div className="project-workspace-title">
            <span className="project-workspace-breadcrumb">
              Proyecto académico
            </span>
            <div className="project-workspace-title-row">
              <h1>{project.title}</h1>
              <span className="project-status-badge">{statusLabel}</span>
            </div>
            <p>
              {project.universityName}
              {project.careerName ? ` · ${project.careerName}` : ''}
            </p>
          </div>
          {(isOwner ||
            (isAssignedDirector && project.status === 'IN_REVIEW')) && (
            <div className="project-workspace-header-actions">
              <div className="project-workflow-actions">
                {isOwner &&
                  (project.status === 'DRAFT' ||
                    project.status === 'CHANGES_REQUESTED') && (
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={isWorking}
                      onClick={() =>
                        void runAction(
                          () => projectsApi.submit(projectId),
                          'El proyecto se envió a revisión.',
                        )
                      }
                    >
                      <Send size={16} aria-hidden="true" />
                      Enviar a revisión
                    </button>
                  )}
                {isOwner &&
                  (project.status === 'APPROVED' ||
                    (project.status === 'HIDDEN' && project.approvedAt)) && (
                    <button
                      className="button button-primary"
                      type="button"
                      disabled={isWorking}
                      onClick={() =>
                        void runAction(
                          () => projectsApi.publish(projectId),
                          'El proyecto se publicó.',
                        )
                      }
                    >
                      {project.status === 'HIDDEN' ? 'Republicar' : 'Publicar'}
                    </button>
                  )}
                {isOwner && project.status !== 'HIDDEN' && (
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={isWorking}
                    onClick={() =>
                      void runAction(
                        () => projectsApi.hide(projectId),
                        'El proyecto se ocultó del catálogo.',
                      )
                    }
                  >
                    Ocultar
                  </button>
                )}
                {isAssignedDirector && project.status === 'IN_REVIEW' && (
                  <span className="project-review-callout">
                    Tienes una revisión pendiente
                  </span>
                )}
              </div>
              {isOwner && (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setIsInviteOpen(true)}
                >
                  <UserPlus size={16} aria-hidden="true" />
                  Invitar colaborador
                </button>
              )}
            </div>
          )}
        </header>

        <nav
          className="project-workspace-tabs"
          aria-label="Secciones del proyecto"
        >
          <button
            type="button"
            aria-current={activeSection === 'work' ? 'page' : undefined}
            onClick={() => setActiveSection('work')}
          >
            Trabajar
          </button>
          <button
            type="button"
            aria-current={activeSection === 'overview' ? 'page' : undefined}
            onClick={() => setActiveSection('overview')}
          >
            Resumen
          </button>
          <button
            type="button"
            aria-current={activeSection === 'team' ? 'page' : undefined}
            onClick={() => setActiveSection('team')}
          >
            Equipo <span>{project.members.length}</span>
          </button>
          <button
            type="button"
            aria-current={activeSection === 'activity' ? 'page' : undefined}
            onClick={() => setActiveSection('activity')}
          >
            Actividad <span>{activity.length}</span>
          </button>
          <button
            type="button"
            aria-current={activeSection === 'insights' ? 'page' : undefined}
            onClick={() => setActiveSection('insights')}
          >
            Análisis
          </button>
        </nav>

        <div
          id="project-workspace-panel"
          className="project-workspace-panel"
          aria-live="polite"
        >
          {activeSection === 'overview' && (
            <ProjectWorkspaceOverview project={project} />
          )}

          {activeSection === 'work' && (
            <ProjectWorkspaceFileBrowser
              projectId={projectId}
              workspaceContent={
                <>
                  <article className="project-detail-card project-work-description">
                    <span className="section-eyebrow">
                      Descripción del proyecto
                    </span>
                    <h2>Acerca de este proyecto</h2>
                    <p className="project-detail-description">
                      {project.description}
                    </p>
                    {project.keywords.length > 0 && (
                      <div
                        className="project-keywords"
                        aria-label="Temas del proyecto"
                      >
                        {project.keywords.map((keyword) => (
                          <span className="project-keyword" key={keyword}>
                            {keyword}
                          </span>
                        ))}
                      </div>
                    )}
                  </article>
                  <ProjectWorkspaceActivity
                    key={`collaboration-${canReview ? 'review' : 'feedback'}`}
                    mode="collaboration"
                    initialSection={canReview ? 'reviews' : 'feedback'}
                    feedbackLabel={feedbackLabel}
                    activity={activity}
                    activityError={activityError}
                    activityLoading={activityLoading}
                    feedback={feedback}
                    feedbackError={feedbackError}
                    feedbackBody={feedbackBody}
                    feedbackCategory={feedbackCategory}
                    reviews={reviews}
                    reviewError={reviewError}
                    reviewDecision={reviewDecision}
                    reviewComments={reviewComments}
                    isWorking={isWorking}
                    canReview={canReview}
                    showReviewNotPending={
                      user.role === 'DIRECTOR' &&
                      isAssignedDirector &&
                      project.status !== 'IN_REVIEW'
                    }
                    onFeedbackBodyChange={setFeedbackBody}
                    onFeedbackCategoryChange={setFeedbackCategory}
                    onAddFeedback={addFeedback}
                    onReviewDecisionChange={setReviewDecision}
                    onReviewCommentsChange={setReviewComments}
                    onSubmitReview={submitReview}
                  />
                </>
              }
              files={project.files}
              fileVersions={fileVersions}
              openVersionsFor={openVersionsFor}
              canManageFiles={canManageFiles}
              isWorking={isWorking}
              selectedFile={selectedFile}
              fileDescription={fileDescription}
              fileInputVersion={fileInputVersion}
              onDownload={(fileId, fileName) =>
                void downloadFile(fileId, fileName)
              }
              onToggleVersions={(fileId) => void toggleFileVersions(fileId)}
              onReplaceFile={replaceFileVersion}
              onRemoveFile={removeFile}
              onSelectedFileChange={setSelectedFile}
              onFileDescriptionChange={setFileDescription}
              onUpload={uploadFile}
            />
          )}

          {activeSection === 'team' && (
            <section className="project-detail-card">
              <div className="project-workspace-section-heading">
                <div>
                  <span className="section-eyebrow">Colaboración</span>
                  <h2>Equipo del proyecto</h2>
                </div>
                {isOwner && (
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setIsInviteOpen(true)}
                  >
                    <UserPlus size={16} aria-hidden="true" />
                    Invitar
                  </button>
                )}
              </div>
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
                        {member.role === 'OWNER'
                          ? 'Responsable'
                          : 'Colaborador/a'}
                      </small>
                    </span>
                    {isOwner && member.userId !== user.id && (
                      <button
                        className="text-link"
                        type="button"
                        disabled={isWorking}
                        onClick={() => void removeMember(member.id)}
                      >
                        Quitar
                      </button>
                    )}
                  </li>
                ))}
                {project.director && (
                  <li>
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
                  <li className="project-team-empty">
                    Aún no hay integrantes.
                  </li>
                )}
              </ul>

              {invitationError ? (
                <p className="form-error" role="alert">
                  {invitationError}
                </p>
              ) : invitations.some(
                  (invitation) => invitation.status === 'PENDING',
                ) ? (
                <div className="project-pending-invitations">
                  <strong>Invitaciones pendientes</strong>
                  {invitations
                    .filter((invitation) => invitation.status === 'PENDING')
                    .map((invitation) => (
                      <div key={invitation.id}>
                        <span>
                          {invitation.invitedUser.firstName}{' '}
                          {invitation.invitedUser.lastName} ·{' '}
                          {invitation.role === 'DIRECTOR'
                            ? 'Director/a'
                            : 'Colaborador/a'}
                        </span>
                        {isOwner && (
                          <button
                            className="text-link"
                            type="button"
                            disabled={isWorking}
                            onClick={() =>
                              void cancelInvitation(invitation.id)
                            }
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              ) : null}
            </section>
          )}

          {activeSection === 'activity' && (
            <ProjectWorkspaceActivity
              mode="history"
              feedbackLabel={feedbackLabel}
              activity={activity}
              activityError={activityError}
              activityLoading={activityLoading}
              feedback={feedback}
              feedbackError={feedbackError}
              feedbackBody={feedbackBody}
              feedbackCategory={feedbackCategory}
              reviews={reviews}
              reviewError={reviewError}
              reviewDecision={reviewDecision}
              reviewComments={reviewComments}
              isWorking={isWorking}
              canReview={canReview}
              showReviewNotPending={
                user.role === 'DIRECTOR' &&
                isAssignedDirector &&
                project.status !== 'IN_REVIEW'
              }
              onFeedbackBodyChange={setFeedbackBody}
              onFeedbackCategoryChange={setFeedbackCategory}
              onAddFeedback={addFeedback}
              onReviewDecisionChange={setReviewDecision}
              onReviewCommentsChange={setReviewComments}
              onSubmitReview={submitReview}
            />
          )}

          {activeSection === 'insights' && (
            <ProjectWorkspaceInsights
              project={project}
              activity={activity}
              activityError={activityError}
              activityLoading={activityLoading}
            />
          )}
        </div>
      </section>

      {isInviteOpen && isOwner && (
        <CenteredModal
          title="Invitar al proyecto"
          description="Añade a un colaborador o asigna un director para continuar el trabajo en equipo."
          isDismissible={!isWorking}
          onClose={() => setIsInviteOpen(false)}
        >
          <form
            className="project-invite-form"
            onSubmit={(event) => void handleInviteSubmit(event)}
          >
            {invitationError && (
              <p className="form-error" role="alert">
                {invitationError}
              </p>
            )}
            <label className="form-field">
              <span>Correo institucional</span>
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(event) => setInviteEmail(event.target.value)}
                placeholder="persona@universidad.edu.ec"
              />
            </label>
            <label className="form-field">
              <span>Rol en el proyecto</span>
              <select
                value={inviteRole}
                onChange={(event) =>
                  setInviteRole(
                    event.target.value as 'COLLABORATOR' | 'DIRECTOR',
                  )
                }
              >
                <option value="COLLABORATOR">Colaborador/a</option>
                <option value="DIRECTOR">Director/a</option>
              </select>
            </label>
            <div className="project-form-actions">
              <button
                className="button button-ghost"
                type="button"
                disabled={isWorking}
                onClick={() => setIsInviteOpen(false)}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                type="submit"
                disabled={isWorking}
              >
                <UserPlus size={16} aria-hidden="true" />
                Enviar invitación
              </button>
            </div>
          </form>
        </CenteredModal>
      )}

      {(actionError || successMessage) && (
        <ToastNotification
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
