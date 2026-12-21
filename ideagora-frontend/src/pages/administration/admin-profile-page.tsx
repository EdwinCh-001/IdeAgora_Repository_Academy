import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import {
  Camera,
  CheckCircle2,
  LoaderCircle,
  Save,
} from 'lucide-react'
import type {
  AuthenticatedUser,
  UserRole,
} from '../../entities/user'
import { profileApi } from '../../features/profile'
import {
  profileSchema,
  type ProfileFormValues,
} from '../../features/profile'
import type { MyProfile } from '../../features/profile'
import { getApiErrorMessage } from '../../shared/api/api-client'
import { resolveApiAssetUrl } from '../../shared/api/media-url'
import { ToastNotification } from '../../shared/ui/toast-notification'
import { AdminWorkspace } from '../../widgets/layout'
import type { AdminWorkspaceRole } from '../../entities/user'

type AdministratorUser = AuthenticatedUser & { role: AdminWorkspaceRole }

interface AdminProfilePageProps {
  user: AdministratorUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
  onProfileUpdated?: (user: AuthenticatedUser) => void
}

const roleLabels: Record<AdminWorkspaceRole, string> = {
  ADMIN_GLOBAL: 'Administrador global',
  ADMIN_LOCAL: 'Administrador local',
}

const statusLabels: Record<string, string> = {
  ACTIVE: 'Cuenta activa',
  SUSPENDED: 'Cuenta suspendida',
  PENDING_VERIFICATION: 'Verificación pendiente',
}

function toFormValues(profile: MyProfile): ProfileFormValues {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    phone: profile.phone ?? '',
    jobTitle: profile.jobTitle ?? '',
  }
}

export function AdminProfilePage({
  user,
  onNavigate,
  onLogout,
  onProfileUpdated,
}: AdminProfilePageProps) {
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [reloadVersion, setReloadVersion] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user.firstName,
      lastName: user.lastName,
      phone: '',
      jobTitle: '',
    },
    mode: 'onTouched',
  })

  useEffect(() => {
    let active = true
    void profileApi
      .get()
      .then((result) => {
        if (!active) return
        setProfile(result)
        form.reset(toFormValues(result))
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(
            getApiErrorMessage(error, 'No se pudo cargar tu perfil.'),
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [form, reloadVersion])

  useEffect(() => {
    if (!avatarPreview) return
    return () => URL.revokeObjectURL(avatarPreview)
  }, [avatarPreview])

  const chooseAvatar = (file: File | null) => {
    setErrorMessage('')
    if (!file) {
      setAvatarFile(null)
      setAvatarPreview(null)
      return
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setErrorMessage('La fotografía debe ser una imagen JPG o PNG.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('La fotografía no puede superar 5 MB.')
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const submit = form.handleSubmit(async (values) => {
    setIsSaving(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const updated = await profileApi.update({
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: values.phone.trim(),
        jobTitle: values.jobTitle.trim(),
        avatar: avatarFile,
      })
      setProfile(updated)
      form.reset(toFormValues(updated))
      setAvatarFile(null)
      setAvatarPreview(null)
      setSuccessMessage('Tu perfil se actualizó correctamente.')
      onProfileUpdated?.({
        id: updated.id,
        email: updated.email,
        firstName: updated.firstName,
        lastName: updated.lastName,
        role: updated.role as UserRole,
      })
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, 'No se pudo guardar tu perfil.'),
      )
    } finally {
      setIsSaving(false)
    }
  })

  const avatarSrc =
    avatarPreview ?? resolveApiAssetUrl(profile?.avatarUrl ?? null)
  const initials =
    `${profile?.firstName.charAt(0) ?? ''}${profile?.lastName.charAt(0) ?? ''}`.toUpperCase() ||
    'AD'

  return (
    <AdminWorkspace
      role={user.role}
      roleLabel={roleLabels[user.role]}
      activeSection="profile"
      userName={`${user.firstName} ${user.lastName}`}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      <main className="profile-page page-container">
        {isLoading ? (
          <div className="project-detail-status" role="status">
            <LoaderCircle className="spin" size={22} aria-hidden="true" />
            Cargando tu perfil…
          </div>
        ) : loadError || !profile ? (
          <div className="explore-empty-state" role="alert">
            <h2>No se pudo cargar tu perfil</h2>
            <p>{loadError || 'Vuelve a intentarlo en unos minutos.'}</p>
            <button
              className="button button-primary"
              type="button"
              onClick={() => {
                setIsLoading(true)
                setLoadError('')
                setReloadVersion((version) => version + 1)
              }}
            >
              Reintentar
            </button>
          </div>
        ) : (
          <div className="profile-layout">
            <aside className="profile-summary-card">
              <div className="profile-avatar-wrap">
                {avatarSrc ? (
                  <img
                    className="profile-avatar"
                    src={avatarSrc}
                    alt={`Fotografía de ${profile.firstName} ${profile.lastName}`}
                  />
                ) : (
                  <span className="profile-avatar profile-avatar-fallback">
                    {initials}
                  </span>
                )}
                <label className="profile-avatar-button" title="Cambiar foto">
                  <Camera size={16} aria-hidden="true" />
                  <span className="visually-hidden">Cambiar fotografía</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    onChange={(event) =>
                      chooseAvatar(event.target.files?.[0] ?? null)
                    }
                  />
                </label>
              </div>
              <h2>
                {profile.firstName} {profile.lastName}
              </h2>
              <span className="profile-role-chip">
                {roleLabels[user.role]}
              </span>

              <dl className="profile-facts">
                <div>
                  <dt>Correo electrónico</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Estado de cuenta</dt>
                  <dd>
                    <span className="profile-status">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      {statusLabels[profile.status] ?? profile.status}
                    </span>
                  </dd>
                </div>
              </dl>
            </aside>

            <form className="profile-form-card" onSubmit={submit} noValidate>
              <div className="profile-form-heading">
                <div className="back-page">
                  <h2>Información de la cuenta</h2>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => onNavigate('/admin/dashboard')}
                  >
                    Volver al panel
                  </button>
                </div>
                <p>
                  Administra tus datos de contacto y la información de tu cuenta.
                </p>
              </div>

              <div className="form-grid">
                <label className="field">
                  <span className="field-label">Nombres</span>
                  <input
                    type="text"
                    aria-invalid={Boolean(form.formState.errors.firstName)}
                    {...form.register('firstName')}
                  />
                  {form.formState.errors.firstName?.message && (
                    <span className="field-error">
                      {form.formState.errors.firstName.message}
                    </span>
                  )}
                </label>
                <label className="field">
                  <span className="field-label">Apellidos</span>
                  <input
                    type="text"
                    aria-invalid={Boolean(form.formState.errors.lastName)}
                    {...form.register('lastName')}
                  />
                  {form.formState.errors.lastName?.message && (
                    <span className="field-error">
                      {form.formState.errors.lastName.message}
                    </span>
                  )}
                </label>
                <label className="field">
                  <span className="field-label">Teléfono</span>
                  <input
                    type="tel"
                    placeholder="+593 99 999 9999"
                    aria-invalid={Boolean(form.formState.errors.phone)}
                    {...form.register('phone')}
                  />
                  {form.formState.errors.phone?.message && (
                    <span className="field-error">
                      {form.formState.errors.phone.message}
                    </span>
                  )}
                </label>
                <label className="field">
                  <span className="field-label">Cargo administrativo</span>
                  <input
                    type="text"
                    placeholder="Ej. administrador de facultad"
                    aria-invalid={Boolean(form.formState.errors.jobTitle)}
                    {...form.register('jobTitle')}
                  />
                  {form.formState.errors.jobTitle?.message && (
                    <span className="field-error">
                      {form.formState.errors.jobTitle.message}
                    </span>
                  )}
                </label>
              </div>

              <div className="profile-form-actions">
                <button
                  className="button button-primary"
                  type="submit"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <LoaderCircle
                      className="spin"
                      size={16}
                      aria-hidden="true"
                    />
                  ) : (
                    <Save size={16} aria-hidden="true" />
                  )}
                  {isSaving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        )}
        <ToastNotification
          errorMessage={errorMessage}
          successMessage={successMessage}
          onClose={() => {
            setErrorMessage('')
            setSuccessMessage('')
          }}
        />
      </main>
    </AdminWorkspace>
  )
}
