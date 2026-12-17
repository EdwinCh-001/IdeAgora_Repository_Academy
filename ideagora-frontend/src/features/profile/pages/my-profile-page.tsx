import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  LoaderCircle,
  Save,
  UserRound,
} from 'lucide-react'
import type { AuthenticatedUser, UserRole } from '../../auth/types/auth-types'
import { profileApi } from '../api/profile-api'
import {
  profileSchema,
  type ProfileFormValues,
} from '../schemas/profile-schema'
import type {
  InterestOption,
  MyProfile,
} from '../types/profile-types'
import { directorProfileApi } from '../../profiles/api/director-profile-api'
import type { DirectorProfile } from '../../profiles/types/director-profile'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { resolveApiAssetUrl } from '../../../shared/api/media-url'
import { PublicLayout } from '../../../shared/ui/public-layout'

interface MyProfilePageProps {
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
  onProfileUpdated?: (user: AuthenticatedUser) => void
}

const roleLabels: Record<string, string> = {
  STUDENT: 'Estudiante',
  DIRECTOR: 'Director/a',
  ADMIN_LOCAL: 'Administrador local',
  ADMIN_GLOBAL: 'Administrador global',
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

export function MyProfilePage({
  user,
  onNavigate,
  onLogout,
  onProfileUpdated,
}: MyProfilePageProps) {
  const [profile, setProfile] = useState<MyProfile | null>(null)
  const [directorProfile, setDirectorProfile] =
    useState<DirectorProfile | null>(null)
  const [directorProfileError, setDirectorProfileError] = useState('')
  const [interests, setInterests] = useState<InterestOption[]>([])
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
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
    void Promise.all([profileApi.get(), profileApi.listInterests()])
      .then(([profileResult, interestResult]) => {
        if (!active) return
        setProfile(profileResult)
        if (profileResult.role !== user.role) {
          onProfileUpdated?.({
            ...user,
            firstName: profileResult.firstName,
            lastName: profileResult.lastName,
            role: profileResult.role as UserRole,
          })
        }
        setInterests(interestResult)
        setSelectedInterests(
          profileResult.interests.map((interest) => interest.id),
        )
        form.reset(toFormValues(profileResult))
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
  }, [form, onProfileUpdated, user])

  useEffect(() => {
    if (user.role !== 'STUDENT') return

    let active = true
    void directorProfileApi
      .get()
      .then((result) => {
        if (active) setDirectorProfile(result)
      })
      .catch((error: unknown) => {
        if (active) {
          setDirectorProfileError(
            getApiErrorMessage(
              error,
              'No se pudo consultar el estado de tu solicitud.',
            ),
          )
        }
      })
    return () => {
      active = false
    }
  }, [user.role])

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

  const toggleInterest = (interestId: string) => {
    setSelectedInterests((current) =>
      current.includes(interestId)
        ? current.filter((id) => id !== interestId)
        : [...current, interestId],
    )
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
        interestIds: selectedInterests,
        avatar: avatarFile,
      })
      setProfile(updated)
      setSelectedInterests(
        updated.interests.map((interest) => interest.id),
      )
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
    'IA'

  return (
    <PublicLayout
      currentPath="/perfil"
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <section className="profile-page page-container">
        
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
              onClick={() => window.location.reload()}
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
                {roleLabels[profile.role] ?? profile.role}
              </span>
              
              <dl className="profile-facts">
                <div>
                  <dt>Correo institucional</dt>
                  <dd>{profile.email}</dd>
                </div>
                <div>
                  <dt>Universidad</dt>
                  <dd>{profile.universityName ?? 'No asignada'}</dd>
                </div>
                <div>
                  <dt>Sede</dt>
                  <dd>{profile.campusName ?? 'No asignada'}</dd>
                </div>
                <div>
                  <dt>Facultad</dt>
                  <dd>{profile.facultyName ?? 'No asignada'}</dd>
                </div>
                <div>
                  <dt>Carrera</dt>
                  <dd>{profile.careerName ?? 'No asignada'}</dd>
                </div>
                <div>
                  <dt>Estado</dt>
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
                  <h2>Información personal</h2>
                  {user.role === 'ADMIN_GLOBAL' || user.role === 'ADMIN_LOCAL' ? (
                    <button
                        className="button button-secondary"
                        type="button"
                        onClick={() =>
                          onNavigate(
                            user.role === 'ADMIN_GLOBAL'
                              ? '/admin/global'
                              : '/admin/university',
                          )
                        }
                    >
                        Volver al panel
                    </button>
                  ) : user.role === 'STUDENT' &&
                    directorProfile?.validationStatus === 'PENDING' ? (
                    <span className="profile-application-status">
                      Solicitud en revisión
                    </span>
                  ) : user.role === 'STUDENT' &&
                    directorProfile?.validationStatus === 'APPROVED' ? (
                    <span className="profile-application-status">
                      Solicitud aprobada
                    </span>
                  ) : user.role === 'STUDENT' ? (
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={() => onNavigate('/perfil/ascender-director')}
                    >
                      {directorProfile?.validationStatus === 'DRAFT'
                        ? 'Continuar solicitud'
                        : directorProfile?.validationStatus === 'REJECTED'
                          ? 'Actualizar solicitud'
                          : 'Ascender a Director'}
                    </button>
                  ) : null}
                </div>
                <p>
                  Tu correo, universidad y programa académico los administra tu
                  institución.
                </p>
              </div>

              {directorProfileError && user.role === 'STUDENT' && (
                <p className="form-error profile-feedback" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  {directorProfileError}
                </p>
              )}

              {errorMessage && (
                <p className="form-error profile-feedback" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  {errorMessage}
                </p>
              )}
              {successMessage && (
                <p className="form-success profile-feedback" role="status">
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {successMessage}
                </p>
              )}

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
                  <span className="field-label">Cargo o rol académico</span>
                  <input
                    type="text"
                    placeholder="Docente, investigador/a, estudiante…"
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

              <div className="profile-interests">
                <div className="profile-interests-heading">
                  <span className="field-label">
                    <UserRound size={15} aria-hidden="true" />
                    Etiquetas de interés
                  </span>
                  <span className="field-hint">
                    {selectedInterests.length} seleccionadas · máximo 20
                  </span>
                </div>
                <div className="profile-interest-grid">
                  {interests.map((interest) => (
                    <label
                      className={`profile-interest-chip${selectedInterests.includes(interest.id) ? ' is-selected' : ''}`}
                      key={interest.id}
                    >
                      <input
                        type="checkbox"
                        checked={selectedInterests.includes(interest.id)}
                        disabled={
                          !selectedInterests.includes(interest.id) &&
                          selectedInterests.length >= 20
                        }
                        onChange={() => toggleInterest(interest.id)}
                      />
                      {interest.name}
                    </label>
                  ))}
                </div>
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
      </section>
    </PublicLayout>
  )
}
