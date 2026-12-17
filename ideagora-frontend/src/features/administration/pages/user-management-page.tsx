import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { Search } from 'lucide-react'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { userManagementApi } from '../api/user-management-api'
import {
  userManagementActionSchema,
  type UserManagementActionValues,
} from '../schemas/user-management-schema'
import type { ManagedUser, UserRole } from '../types/managed-user'
import { AdminWorkspace } from '../../../shared/ui/admin-workspace'
import { NotificationModal } from '../../../shared/ui/notification-modal'

interface UserManagementPageProps {
  role: UserRole
  userName: string
  onLogout: () => Promise<void>
  onNavigate: (path: string) => void
}

const initialValues: UserManagementActionValues = {
  confirmationName: '',
  password: '',
  reason: '',
  permanent: true,
  endsAt: '',
}

const roleLabels: Record<UserRole, string> = {
  ADMIN_GLOBAL: 'Administrador global',
  ADMIN_LOCAL: 'Administrador local',
  STUDENT: 'Estudiante',
  DIRECTOR: 'Director/a',
}

const statusLabels = {
  ACTIVE: 'Activa',
  SUSPENDED: 'Suspendida',
  PENDING_VERIFICATION: 'Pendiente de verificación',
} as const

function formatDate(value: string | null): string {
  if (!value) return 'Permanente'
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function userInitials(user: ManagedUser): string {
  return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
}

function toLocalDateTimeInput(value: Date): string {
  const localDate = new Date(value.getTime() - value.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}

export function UserManagementPage({
  role,
  userName,
  onLogout,
  onNavigate,
}: UserManagementPageProps) {
  const [users, setUsers] = useState<ManagedUser[]>([])
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('')
  const [statusFilter, setStatusFilter] = useState<
    ManagedUser['status'] | ''
  >('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [minimumEndAt] = useState(() =>
    toLocalDateTimeInput(new Date(Date.now() + 60_000)),
  )
  const form = useForm<UserManagementActionValues>({
    resolver: zodResolver(userManagementActionSchema),
    defaultValues: initialValues,
    mode: 'onTouched',
  })
  const isPermanent = useWatch({
    control: form.control,
    name: 'permanent',
  })

  const loadUsers = async () => {
    try {
      const result = await userManagementApi.list()
      setUsers(result)
      setSelectedUser((current) =>
        current ? result.find(({ id }) => id === current.id) ?? null : null,
      )
      return true
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No se pudieron cargar las cuentas.'),
      )
      return false
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    void userManagementApi
      .list()
      .then((result) => {
        if (active) setUsers(result)
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            getApiErrorMessage(error, 'No se pudieron cargar las cuentas.'),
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

  const beginAction = (user: ManagedUser) => {
    setSelectedUser(user)
    form.reset(initialValues)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const submit = form.handleSubmit(async (values) => {
    if (!selectedUser) return
    setIsSaving(true)
    setErrorMessage('')
    setSuccessMessage('')
    const commonPayload = {
      confirmationName: values.confirmationName,
      password: values.password,
      reason: values.reason,
    }
    try {
      if (selectedUser.status === 'ACTIVE') {
        await userManagementApi.suspend(selectedUser.id, {
          ...commonPayload,
          permanent: values.permanent,
          endsAt: values.permanent
            ? null
            : new Date(values.endsAt).toISOString(),
        })
        setSuccessMessage('La cuenta fue suspendida y se notificó por correo.')
      } else {
        await userManagementApi.reactivate(selectedUser.id, commonPayload)
        setSuccessMessage('La cuenta fue reactivada y se notificó por correo.')
      }
      setSelectedUser(null)
      form.reset(initialValues)
      await loadUsers()
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo completar la acción. Revisa la conexión e inténtalo de nuevo.',
        ),
      )
      await loadUsers()
    } finally {
      setIsSaving(false)
    }
  })

  const isGlobalAdmin = role === 'ADMIN_GLOBAL'
  const filteredUsers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    return users.filter((user) => {
      const matchesTerm =
        !term ||
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      const matchesRole = !roleFilter || user.role === roleFilter
      const matchesStatus = !statusFilter || user.status === statusFilter
      return matchesTerm && matchesRole && matchesStatus
    })
  }, [roleFilter, searchTerm, statusFilter, users])
  return (
    <AdminWorkspace
      role={isGlobalAdmin ? 'ADMIN_GLOBAL' : 'ADMIN_LOCAL'}
      roleLabel={isGlobalAdmin ? 'Administrador global' : 'Administrador local'}
      activeSection="users"
      userName={userName}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
    <main className="university-admin user-management-admin">
      <header className="university-admin-header">
        <div>
          <p className="eyebrow">
            {isGlobalAdmin ? 'Administración global' : 'Administración local'}
          </p>
          <h1>Gestión de usuarios</h1>
          <p>
            {isGlobalAdmin
              ? 'Consulta cuentas y gestiona administradores locales y usuarios.'
              : 'Consulta y gestiona las cuentas de tu institución.'}
          </p>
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

      <section className="admin-card managed-users-panel">
        <div className="admin-card-heading">
          <div>
            <h2>Cuentas administrables</h2>
          </div>
          <span className="count-pill">{filteredUsers.length} resultados</span>
        </div>
        <div className="admin-toolbar">
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <span className="visually-hidden">Buscar usuarios</span>
            <input
              type="search"
              placeholder="Buscar por nombre o correo"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </label>
          <label className="compact-field">
            <span className="visually-hidden">Filtrar por rol</span>
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as UserRole | '')
              }
            >
              <option value="">Todos los roles</option>
              <option value="STUDENT">Estudiantes</option>
              <option value="DIRECTOR">Directores</option>
              <option value="ADMIN_LOCAL">Administradores locales</option>
              <option value="ADMIN_GLOBAL">Administradores globales</option>
            </select>
          </label>
          <label className="compact-field">
            <span className="visually-hidden">Filtrar por estado</span>
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as ManagedUser['status'] | '')
              }
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVE">Activas</option>
              <option value="SUSPENDED">Suspendidas</option>
              <option value="PENDING_VERIFICATION">Pendientes</option>
            </select>
          </label>
        </div>
        {isLoading ? (
          <p className="empty-state" role="status">
            Cargando cuentas…
          </p>
        ) : users.length === 0 ? (
          <p className="empty-state">
            No hay cuentas disponibles para gestionar.
          </p>
        ) : filteredUsers.length === 0 ? (
          <div className="empty-state">
            <strong>No encontramos cuentas con esos filtros.</strong>
            <span>Prueba con otro nombre, rol o estado.</span>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Rol</th>
                  <th scope="col">Universidad</th>
                  <th scope="col">Estado</th>
                  <th scope="col">
                    <span className="visually-hidden">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => {
                  const fullName = `${user.firstName} ${user.lastName}`
                  const canManage =
                    user.status === 'ACTIVE' || user.status === 'SUSPENDED'
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="table-user">
                          <span className="avatar" aria-hidden="true">
                            {userInitials(user)}
                          </span>
                          <span>
                            <strong>{fullName}</strong>
                            <small>{user.email}</small>
                            {user.suspension && (
                              <small className="table-user-note">
                                Motivo: {user.suspension.reason} · Finaliza:{' '}
                                {formatDate(user.suspension.endsAt)}
                              </small>
                            )}
                          </span>
                        </div>
                      </td>
                      <td>{roleLabels[user.role]}</td>
                      <td>{user.universityName ?? '—'}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            user.status === 'ACTIVE'
                              ? 'is-active'
                              : user.status === 'SUSPENDED'
                                ? 'is-suspended'
                                : 'is-pending'
                          }`}
                        >
                          {statusLabels[user.status]}
                        </span>
                      </td>
                      <td>
                        <button
                          className={
                            user.status === 'ACTIVE'
                              ? 'table-action is-danger'
                              : 'table-action'
                          }
                          type="button"
                          disabled={!canManage}
                          onClick={() => beginAction(user)}
                        >
                          {user.status === 'ACTIVE'
                            ? 'Suspender'
                            : user.status === 'SUSPENDED'
                              ? 'Reactivar'
                              : 'No disponible'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedUser && (
        <section
          className="university-panel user-action-panel"
          aria-labelledby="user-action-title"
        >
          <div className="university-panel-heading">
            <div>
              <p className="eyebrow">Confirmación de seguridad</p>
              <h2 id="user-action-title">
                {selectedUser.status === 'ACTIVE'
                  ? 'Suspender cuenta'
                  : 'Reactivar cuenta'}
              </h2>
            </div>
            <button
              className="button button-secondary"
              type="button"
              disabled={isSaving}
              onClick={() => setSelectedUser(null)}
            >
              Cancelar
            </button>
          </div>
          <p className="card-intro">
            Para confirmar, escribe el nombre completo mostrado y tu contraseña.
            Se enviará un correo al usuario con el motivo.
          </p>
          <form onSubmit={submit} noValidate>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Nombre exacto del usuario</span>
                <input
                  autoComplete="off"
                  {...form.register('confirmationName')}
                />
                {form.formState.errors.confirmationName && (
                  <span className="field-error">
                    {form.formState.errors.confirmationName.message}
                  </span>
                )}
              </label>
              <label className="field">
                <span className="field-label">Tu contraseña</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  {...form.register('password')}
                />
                {form.formState.errors.password && (
                  <span className="field-error">
                    {form.formState.errors.password.message}
                  </span>
                )}
              </label>
            </div>
            <label className="field">
              <span className="field-label">Motivo</span>
              <textarea rows={3} {...form.register('reason')} />
              {form.formState.errors.reason && (
                <span className="field-error">
                  {form.formState.errors.reason.message}
                </span>
              )}
            </label>
            {selectedUser.status === 'ACTIVE' && (
              <>
                <label className="managed-user-permanent">
                  <input type="checkbox" {...form.register('permanent')} />
                  <span>Suspensión permanente</span>
                </label>
                {!isPermanent && (
                  <label className="field managed-user-end-date">
                    <span className="field-label">
                      Fecha y hora de finalización
                    </span>
                    <input
                      type="datetime-local"
                      min={minimumEndAt}
                      {...form.register('endsAt')}
                    />
                    {form.formState.errors.endsAt && (
                      <span className="field-error">
                        {form.formState.errors.endsAt.message}
                      </span>
                    )}
                  </label>
                )}
              </>
            )}
            <div className="button-row">
              <button
                className={
                  selectedUser.status === 'ACTIVE'
                    ? 'button button-danger'
                    : 'button button-primary'
                }
                type="submit"
                disabled={isSaving}
              >
                {isSaving
                  ? 'Procesando…'
                  : selectedUser.status === 'ACTIVE'
                    ? 'Confirmar suspensión'
                    : 'Confirmar reactivación'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
    </AdminWorkspace>
  )
}
