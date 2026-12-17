import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  EyeOff,
  Flag,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import type { AdminWorkspaceRole } from '../../../shared/ui/admin-workspace'
import { AdminWorkspace } from '../../../shared/ui/admin-workspace'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { reportsApi } from '../../moderation/api/reports-api'
import type {
  ProjectReport,
  ProjectReportAction,
  ProjectReportReason,
  ProjectReportStatus,
} from '../../moderation/types/report-types'

interface AdminReportsPageProps {
  role: AdminWorkspaceRole
  userName: string
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
}

const reasonLabels: Record<ProjectReportReason, string> = {
  SPAM: 'Spam o publicidad',
  INAPPROPRIATE: 'Contenido inapropiado',
  COPYRIGHT: 'Posible infracción de derechos',
  MISLEADING: 'Información engañosa',
  OTHER: 'Otro motivo',
}

const statusLabels: Record<ProjectReportStatus, string> = {
  PENDING: 'Pendiente',
  ESCALATED: 'Escalada',
  DISMISSED: 'Descartada',
  RESOLVED: 'Resuelta',
}

const projectStatusLabels: Record<string, string> = {
  DRAFT: 'Borrador',
  IN_REVIEW: 'En revisión',
  CHANGES_REQUESTED: 'Requiere correcciones',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  PUBLISHED: 'Publicado',
  HIDDEN: 'Oculto',
}

const actionLabels: Record<ProjectReportAction, string> = {
  HIDE: 'Ocultar proyecto',
  RESTORE: 'Restaurar proyecto',
  DISMISS: 'Descartar denuncia',
  ESCALATE: 'Escalar a global',
}

const filterOptions: Array<{ value: ProjectReportStatus | ''; label: string }> = [
  { value: '', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes' },
  { value: 'ESCALATED', label: 'Escaladas' },
  { value: 'RESOLVED', label: 'Resueltas' },
  { value: 'DISMISSED', label: 'Descartadas' },
]

function formatDate(value: string | null): string {
  if (!value) return ''
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function actionsFor(
  report: ProjectReport,
  role: AdminWorkspaceRole,
): ProjectReportAction[] {
  const isOpen = report.status === 'PENDING' || report.status === 'ESCALATED'
  if (isOpen && report.projectStatus === 'PUBLISHED') {
    if (report.status === 'PENDING' && role === 'ADMIN_LOCAL') {
      return ['HIDE', 'DISMISS', 'ESCALATE']
    }
    return ['HIDE', 'DISMISS']
  }
  if (report.projectStatus === 'HIDDEN') {
    return ['RESTORE']
  }
  return []
}

function actionIcon(action: ProjectReportAction) {
  if (action === 'HIDE') return <EyeOff size={15} aria-hidden="true" />
  if (action === 'RESTORE') return <RotateCcw size={15} aria-hidden="true" />
  if (action === 'DISMISS') return <XCircle size={15} aria-hidden="true" />
  return <AlertTriangle size={15} aria-hidden="true" />
}

export function AdminReportsPage({
  role,
  userName,
  onNavigate,
  onLogout,
}: AdminReportsPageProps) {
  const [reports, setReports] = useState<ProjectReport[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<ProjectReportStatus | ''>('')
  const [resolution, setResolution] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const loadReports = useCallback(async () => {
    try {
      const result = await reportsApi.list()
      setReports(result.items)
      setPendingCount(result.pendingCount)
      setSelectedId((current) =>
        current && result.items.some(({ id }) => id === current)
          ? current
          : (result.items[0]?.id ?? null),
      )
      setErrorMessage('')
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No se pudieron cargar las denuncias.'),
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void reportsApi
      .list()
      .then((result) => {
        if (!active) return
        setReports(result.items)
        setPendingCount(result.pendingCount)
        setSelectedId((current) =>
          current && result.items.some(({ id }) => id === current)
            ? current
            : (result.items[0]?.id ?? null),
        )
        setErrorMessage('')
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            getApiErrorMessage(error, 'No se pudieron cargar las denuncias.'),
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const statusCounts = useMemo(() => {
    const counts: Record<ProjectReportStatus, number> = {
      PENDING: 0,
      ESCALATED: 0,
      RESOLVED: 0,
      DISMISSED: 0,
    }
    for (const report of reports) {
      counts[report.status] += 1
    }
    return counts
  }, [reports])

  const filteredReports = useMemo(
    () =>
      reports.filter(
        (report) => !statusFilter || report.status === statusFilter,
      ),
    [reports, statusFilter],
  )
  const selectedReport =
    filteredReports.find(({ id }) => id === selectedId) ??
    filteredReports[0] ??
    null
  const availableActions = selectedReport
    ? actionsFor(selectedReport, role)
    : []

  const selectReport = (report: ProjectReport) => {
    setSelectedId(report.id)
    setResolution('')
    setErrorMessage('')
    setSuccessMessage('')
  }

  const moderate = async (action: ProjectReportAction) => {
    if (!selectedReport) return
    setIsSaving(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      await reportsApi.moderate(selectedReport.id, action, resolution)
      setResolution('')
      await loadReports()
      setSuccessMessage(`${actionLabels[action]}: acción aplicada.`)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo aplicar la acción de moderación.',
        ),
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AdminWorkspace
      role={role}
      roleLabel={
        role === 'ADMIN_GLOBAL'
          ? 'Administrador global'
          : 'Administrador local'
      }
      activeSection="reports"
      userName={userName}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <main className="university-admin reports-admin">
        <header className="university-admin-header">
          <div>
            <p className="eyebrow">Moderación de contenido</p>
            <h1>Denuncias y moderación</h1>
            
          </div>
          <div className="reports-header-actions">
            <div className="reports-summary">
              <span className="reports-summary-icon">
                <Flag size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{pendingCount}</strong>
                <small>pendientes</small>
              </span>
            </div>
            <button
              className="button button-secondary"
              type="button"
              disabled={isLoading}
              onClick={() => {
                setIsLoading(true)
                void loadReports()
              }}
            >
              {isLoading ? (
                <LoaderCircle className="spin" size={16} aria-hidden="true" />
              ) : (
                <RotateCcw size={16} aria-hidden="true" />
              )}
              Actualizar
            </button>
          </div>
        </header>

        <NotificationModal
          errorMessage={errorMessage}
          successMessage={successMessage}
          onClose={() => {
            setErrorMessage('')
            setSuccessMessage('')
          }}
        />

        <div
          className="reports-filter-tabs"
          role="tablist"
          aria-label="Filtrar denuncias por estado"
        >
          {filterOptions.map(({ value, label }) => {
            const count =
              value === '' ? reports.length : statusCounts[value]
            const active = statusFilter === value
            return (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={active}
                className={`reports-filter-tab${active ? ' is-active' : ''}`}
                onClick={() => setStatusFilter(value)}
              >
                <span>{label}</span>
                <span className="reports-filter-count">{count}</span>
              </button>
            )
          })}
        </div>

        {isLoading && reports.length === 0 ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={22} aria-hidden="true" />
            Cargando denuncias…
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="explore-empty-state">
            <span className="explore-empty-icon">
              <ShieldCheck size={25} aria-hidden="true" />
            </span>
            <h2>Sin denuncias en este estado</h2>
            <p>
              No hay reportes pendientes de revisión en esta vista.
            </p>
            {statusFilter !== '' && (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setStatusFilter('')}
              >
                Ver todas las denuncias
              </button>
            )}
          </div>
        ) : (
          <div className="reports-layout">
            <aside className="reports-list-card">
              <div className="reports-list-heading">
                <h2>Bandeja</h2>
                <span>{filteredReports.length}</span>
              </div>
              <ul className="reports-list">
                {filteredReports.map((report) => (
                  <li key={report.id}>
                    <button
                      className={`reports-list-item${selectedReport?.id === report.id ? ' is-selected' : ''}`}
                      type="button"
                      onClick={() => selectReport(report)}
                    >
                      <div className="reports-list-item-top">
                        <span
                          className={`report-status-pill is-${report.status.toLowerCase()}`}
                        >
                          {statusLabels[report.status]}
                        </span>
                        <small>{formatDate(report.createdAt)}</small>
                      </div>
                      <strong>{report.projectTitle}</strong>
                      <small className="reports-list-reason">
                        {reasonLabels[report.reason]} · {report.universityName}
                      </small>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            {selectedReport && (
              <section className="reports-detail-card">
                <div className="reports-detail-heading">
                  <div>
                    <div className="reports-detail-badges">
                      <span
                        className={`report-status-pill is-${selectedReport.status.toLowerCase()}`}
                      >
                        {statusLabels[selectedReport.status]}
                      </span>
                      <span className="report-project-state">
                        Proyecto:{' '}
                        {projectStatusLabels[selectedReport.projectStatus] ??
                          selectedReport.projectStatus}
                      </span>
                    </div>
                    <h2>{selectedReport.projectTitle}</h2>
                    <p>{selectedReport.universityName}</p>
                  </div>
                  {selectedReport.projectStatus === 'PUBLISHED' && (
                    <button
                      className="button button-ghost reports-open-project"
                      type="button"
                      onClick={() =>
                        onNavigate(`/proyectos/${selectedReport.projectId}`)
                      }
                    >
                      Ver proyecto
                      <ExternalLink size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="report-summary-strip">
                  <div>
                    <span>Denunciante</span>
                    <strong>
                      {selectedReport.reporter.firstName}{' '}
                      {selectedReport.reporter.lastName}
                    </strong>
                    <small>{selectedReport.reporter.email}</small>
                  </div>
                  <div>
                    <span>Reportado el</span>
                    <strong>{formatDate(selectedReport.createdAt)}</strong>
                  </div>
                  {selectedReport.reviewedBy && (
                    <div>
                      <span>Revisado por</span>
                      <strong>
                        {selectedReport.reviewedBy.firstName}{' '}
                        {selectedReport.reviewedBy.lastName}
                      </strong>
                      <small>{formatDate(selectedReport.reviewedAt)}</small>
                    </div>
                  )}
                </div>

                <div className="report-detail-block">
                  <h3>Motivo: {reasonLabels[selectedReport.reason]}</h3>
                  <p>
                    {selectedReport.details ??
                      'La persona denunciante no agregó detalles adicionales.'}
                  </p>
                </div>

                {selectedReport.resolution && (
                  <div className="report-detail-block is-resolution">
                    <h3>
                      <ClipboardList size={16} aria-hidden="true" />
                      Resolución registrada
                    </h3>
                    <p>{selectedReport.resolution}</p>
                  </div>
                )}

                {availableActions.length === 0 ? (
                  <p className="report-closed-note">
                    <CheckCircle2 size={16} aria-hidden="true" />
                    Esta denuncia ya fue procesada y no requiere más acciones.
                  </p>
                ) : (
                  <div className="report-decision-box">
                    <h3>Decisión rápida</h3>
                    <label className="field">
                      <span className="field-label">
                        Observación o resolución (opcional)
                      </span>
                      <textarea
                        rows={2}
                        maxLength={500}
                        value={resolution}
                        placeholder="Escribe brevemente el motivo de tu decisión…"
                        onChange={(event) => setResolution(event.target.value)}
                      />
                    </label>
                    <div className="report-action-row">
                      {availableActions.map((action) => (
                        <button
                          className={`button ${
                            action === 'HIDE'
                              ? 'button-danger'
                              : action === 'RESTORE'
                                ? 'button-primary'
                                : 'button-secondary'
                          }`}
                          type="button"
                          key={action}
                          disabled={isSaving}
                          onClick={() => void moderate(action)}
                        >
                          {isSaving ? (
                            <LoaderCircle
                              className="spin"
                              size={15}
                              aria-hidden="true"
                            />
                          ) : (
                            actionIcon(action)
                          )}
                          {actionLabels[action]}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </AdminWorkspace>
  )
}
