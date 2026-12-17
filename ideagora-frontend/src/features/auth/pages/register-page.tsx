import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LoaderCircle,
  MailCheck,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { authApi } from '../api/auth-api'
import {
  registerSchema,
  type RegisterFormInput,
  type RegisterFormValues,
} from '../schemas/register-schema'
import type { RegistrationOptions } from '../types/auth-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { AuthLayout } from '../components/auth-layout'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { PasswordField } from '../components/password-field'
import { PasswordStrengthIndicator } from '../components/password-strength-indicator'

const initialValues: RegisterFormInput = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  facultyId: '',
  careerId: '',
  interestIds: [],
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface RegisterPageProps {
  onNavigate: (path: string) => void
}

export function RegisterPage({ onNavigate }: RegisterPageProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [options, setOptions] = useState<RegistrationOptions | null>(null)
  const [validatedEmail, setValidatedEmail] = useState('')
  const [universityError, setUniversityError] = useState('')
  const [isCheckingUniversity, setIsCheckingUniversity] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [verificationMessage, setVerificationMessage] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const form = useForm<RegisterFormInput, unknown, RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: initialValues,
    mode: 'onTouched',
  })
  const selectedFacultyId = useWatch({
    control: form.control,
    name: 'facultyId',
  })
  const selectedInterestIds = useWatch({
    control: form.control,
    name: 'interestIds',
  })
  const password = useWatch({ control: form.control, name: 'password' })
  const selectedFaculty = options?.faculties.find(
    (faculty) => faculty.id === selectedFacultyId,
  )

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setTimeout(
      () => setResendCooldown((current) => current - 1),
      1000,
    )
    return () => window.clearTimeout(timer)
  }, [resendCooldown])

  const detectUniversity = async (): Promise<RegistrationOptions | null> => {
    const email = form.getValues('email').trim()
    if (!emailPattern.test(email)) {
      setUniversityError('Ingresa un correo institucional válido.')
      return null
    }

    setIsCheckingUniversity(true)
    setUniversityError('')
    try {
      const result = await authApi.getRegistrationOptions(email)
      setOptions(result)
      setValidatedEmail(email)
      form.setValue('facultyId', '')
      form.setValue('careerId', '')
      return result
    } catch (error) {
      setOptions(null)
      setValidatedEmail('')
      setUniversityError(
        getApiErrorMessage(
          error,
          'Tu universidad aún no está disponible para el registro.',
        ),
      )
      return null
    } finally {
      setIsCheckingUniversity(false)
    }
  }

  const emailRegistration = form.register('email', {
    onChange: () => {
      setOptions(null)
      setValidatedEmail('')
      setUniversityError('')
      form.setValue('facultyId', '')
      form.setValue('careerId', '')
    },
    onBlur: () => {
      const email = form.getValues('email').trim()
      if (email.includes('@')) void detectUniversity()
    },
  })

  const validateAccount = async () => {
    setErrorMessage('')
    const valid = await form.trigger([
      'firstName',
      'lastName',
      'email',
      'password',
      'confirmPassword',
    ])
    if (!valid) return
    await detectUniversity()
  }

  const continueToInterests = async () => {
    setErrorMessage('')
    if (!options) {
      await validateAccount()
      return
    }
    const valid = await form.trigger(['facultyId', 'careerId'])
    if (valid) setStep(2)
  }

  const submitRegistration = async (includeInterests: boolean) => {
    setErrorMessage('')
    const values = form.getValues()
    setIsSaving(true)
    try {
      const result = await authApi.register({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        facultyId: values.facultyId,
        careerId: values.careerId,
        interestIds: includeInterests ? values.interestIds : [],
      })
      setVerificationMessage(result.message)
      setStep(3)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo crear la cuenta. Inténtalo nuevamente.',
        ),
      )
    } finally {
      setIsSaving(false)
    }
  }

  const resendVerification = async () => {
    setErrorMessage('')
    setResendMessage('')
    setIsLoading(true)
    try {
      const result = await authApi.resendVerification(form.getValues('email'))
      setResendMessage(result.message)
      setResendCooldown(60)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo enviar un nuevo enlace. Inténtalo nuevamente.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  const toggleInterest = (interestId: string) => {
    const nextIds = selectedInterestIds.includes(interestId)
      ? selectedInterestIds.filter((id) => id !== interestId)
      : [...selectedInterestIds, interestId]
    form.setValue('interestIds', nextIds, { shouldValidate: true })
  }

  if (step === 3) {
    return (
      <AuthLayout
        currentPath="/registro"
        onNavigate={onNavigate}
        eyebrow="Ideas que conectan"
        title="La próxima gran idea empieza en comunidad."
        description="Encuentra proyectos, comparte conocimiento y crea impacto junto a tu comunidad universitaria."
      >
        <section className="auth-main">
          <div className="auth-card auth-verification-card">
            <div className="status-icon status-icon-accent" aria-hidden="true">
              <MailCheck size={24} />
            </div>
            <p className="eyebrow">Un último paso</p>
            <h2>Verifica tu correo</h2>
            <p className="card-intro" role="status">
              {verificationMessage ||
                'Te enviamos un enlace de verificación a tu correo institucional.'}
            </p>
            <p className="verification-email">
              {form.getValues('email')}
            </p>
            <p className="field-hint">
              Si no lo ves, revisa también la carpeta de spam. El enlace estará
              activo por tiempo limitado.
            </p>
            <div className="button-row button-row-stack">
              <button
                className="button button-primary button-block"
                type="button"
                onClick={() => void resendVerification()}
                disabled={isLoading || resendCooldown > 0}
              >
                <RefreshCw size={16} aria-hidden="true" />
                {isLoading
                  ? 'Enviando…'
                  : resendCooldown > 0
                    ? `Reenviar en ${resendCooldown} s`
                    : 'Reenviar enlace'}
              </button>
              <button
                className="button button-secondary button-block"
                type="button"
                onClick={() => {
                  setStep(1)
                  setVerificationMessage('')
                  setResendMessage('')
                  setResendCooldown(0)
                }}
              >
                Cambiar correo
              </button>
            </div>
            {resendMessage && (
              <p className="field-hint auth-info" role="status">
                {resendMessage}
              </p>
            )}
            <p className="auth-link">
              ¿Ya verificaste?{' '}
              <button
                className="auth-inline-link"
                type="button"
                onClick={() => onNavigate('/iniciar-sesion')}
              >
                Inicia sesión
              </button>
            </p>
          </div>
        </section>
        <NotificationModal
          errorMessage={errorMessage}
          onClose={() => setErrorMessage('')}
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      currentPath="/registro"
      onNavigate={onNavigate}
      eyebrow="Ideas que conectan"
      title="La próxima gran idea empieza en comunidad."
      description="Encuentra proyectos, comparte conocimiento y crea impacto junto a tu comunidad universitaria."
    >
      <section className="auth-main">
        <div className="auth-card auth-card-wide">
          <div className="auth-card-topline">
            <span className="eyebrow">Únete a la comunidad</span>
            <span className="step-caption">Paso {step} de 3</span>
          </div>
          <h2>{step === 1 ? 'Crea tu cuenta' : 'Elige tus intereses'}</h2>
          <p className="card-intro">
            {step === 1
              ? 'Conecta con personas e ideas que impulsan la investigación universitaria.'
              : 'Personaliza tu bienvenida y descubre proyectos afines a tus áreas de estudio.'}
          </p>
          <div
            className="stepper"
            role="progressbar"
            aria-label="Progreso del registro"
            aria-valuemin={1}
            aria-valuemax={3}
            aria-valuenow={step}
          >
            {[1, 2, 3].map((number) => (
              <span
                className={`step-segment${step >= number ? ' is-active' : ''}`}
                key={number}
              />
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (step === 1) void continueToInterests()
            }}
            noValidate
          >
            {step === 1 && (
              <>
                <div className="form-grid">
                  <TextField
                    label="Nombres"
                    placeholder="Tus nombres"
                    autoComplete="given-name"
                    registration={form.register('firstName')}
                    error={form.formState.errors.firstName?.message}
                  />
                  <TextField
                    label="Apellidos"
                    placeholder="Tus apellidos"
                    autoComplete="family-name"
                    registration={form.register('lastName')}
                    error={form.formState.errors.lastName?.message}
                  />
                </div>
                <TextField
                  label="Correo institucional"
                  placeholder="nombre@universidad.edu.ec"
                  type="email"
                  autoComplete="email"
                  registration={emailRegistration}
                  error={form.formState.errors.email?.message}
                />
                <div className="university-status">
                  {isCheckingUniversity && (
                    <p className="university-status-line is-loading" role="status">
                      <LoaderCircle
                        className="spin"
                        size={17}
                        aria-hidden="true"
                      />
                      Validando el dominio de tu universidad…
                    </p>
                  )}
                  {!isCheckingUniversity && options && (
                    <div className="university-detected">
                      <CheckCircle2 size={20} aria-hidden="true" />
                      <div>
                        <strong>{options.university.name}</strong>
                        <small>
                          Universidad reconocida por tu correo institucional
                        </small>
                      </div>
                    </div>
                  )}
                  {!isCheckingUniversity && universityError && (
                    <p className="university-status-line is-error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" />
                      {universityError}
                    </p>
                  )}
                  {!isCheckingUniversity && !options && !universityError && (
                    <p className="field-hint">
                      Usaremos el dominio del correo para validar que tu
                      universidad esté activa.
                    </p>
                  )}
                </div>
                <PasswordField
                  label="Contraseña"
                  autoComplete="new-password"
                  placeholder="Crea una contraseña segura"
                  hint="Mínimo 10 caracteres, con mayúscula, minúscula y número."
                  registration={form.register('password')}
                  error={form.formState.errors.password?.message}
                />
                <PasswordStrengthIndicator password={password} />
                <PasswordField
                  label="Repite la contraseña"
                  autoComplete="new-password"
                  placeholder="Vuelve a escribir tu contraseña"
                  registration={form.register('confirmPassword')}
                  error={form.formState.errors.confirmPassword?.message}
                />

                {options && (
                  <div className="academic-block">
                    <div className="academic-block-heading">
                      <span className="section-eyebrow">Perfil académico</span>
                      <p>
                        {validatedEmail
                          ? `Datos de ${options.university.name}`
                          : 'Completa tu información académica.'}
                      </p>
                    </div>
                    <label className="field">
                      <span className="field-label">Facultad</span>
                      <select
                        {...form.register('facultyId', {
                          onChange: () => form.setValue('careerId', ''),
                        })}
                        aria-invalid={Boolean(form.formState.errors.facultyId)}
                      >
                        <option value="">Selecciona tu facultad</option>
                        {options.faculties.map((faculty) => (
                          <option key={faculty.id} value={faculty.id}>
                            {faculty.name}
                          </option>
                        ))}
                      </select>
                      {form.formState.errors.facultyId?.message && (
                        <span className="field-error">
                          {form.formState.errors.facultyId.message}
                        </span>
                      )}
                    </label>
                    <label className="field">
                      <span className="field-label">Carrera</span>
                      <select
                        {...form.register('careerId')}
                        disabled={!selectedFaculty}
                        aria-invalid={Boolean(form.formState.errors.careerId)}
                      >
                        <option value="">Selecciona tu carrera</option>
                        {selectedFaculty?.careers.map((career) => (
                          <option key={career.id} value={career.id}>
                            {career.name}
                          </option>
                        ))}
                      </select>
                      {form.formState.errors.careerId?.message && (
                        <span className="field-error">
                          {form.formState.errors.careerId.message}
                        </span>
                      )}
                    </label>
                    {options.faculties.length === 0 && (
                      <p className="form-error">
                        Esta universidad aún no tiene facultades disponibles para
                        el registro.
                      </p>
                    )}
                  </div>
                )}

                <div className="button-row">
                  {!options ? (
                    <button
                      className="button button-primary button-block"
                      type="button"
                      onClick={() => void validateAccount()}
                      disabled={isCheckingUniversity}
                    >
                      {isCheckingUniversity
                        ? 'Validando universidad…'
                        : 'Validar universidad'}
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      className="button button-primary button-block"
                      type="button"
                      onClick={() => void continueToInterests()}
                      disabled={options.faculties.length === 0}
                    >
                      Siguiente
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </>
            )}

            {step === 2 && options && (
              <>
                <p className="group-label">
                  ¿Qué temas te interesan?{' '}
                  <span className="field-hint">(opcional)</span>
                </p>
                <p className="field-hint">
                  Puedes cambiarlos más adelante desde tu perfil.
                </p>
                <div className="interest-list">
                  {options.interests.map((interest) => (
                    <label className="interest-chip" key={interest.id}>
                      <input
                        type="checkbox"
                        checked={selectedInterestIds.includes(interest.id)}
                        onChange={() => toggleInterest(interest.id)}
                      />
                      <Sparkles size={14} aria-hidden="true" />
                      {interest.name}
                    </label>
                  ))}
                </div>
                {options.interests.length === 0 && (
                  <p className="field-hint">
                    Podrás agregar tus intereses más adelante desde tu perfil.
                  </p>
                )}
                <div className="button-row button-row-wrap">
                  <button
                    className="button button-ghost"
                    type="button"
                    onClick={() => setStep(1)}
                    disabled={isSaving}
                  >
                    <ArrowLeft size={16} aria-hidden="true" />
                    Atrás
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => void submitRegistration(false)}
                    disabled={isSaving}
                  >
                    Omitir por ahora
                  </button>
                  <button
                    className="button button-primary"
                    type="button"
                    onClick={() => void submitRegistration(true)}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Creando cuenta…' : 'Crear cuenta'}
                  </button>
                </div>
              </>
            )}
          </form>

          <p className="auth-link">
            ¿Ya tienes cuenta?{' '}
            <button
              className="auth-inline-link"
              type="button"
              onClick={() => onNavigate('/iniciar-sesion')}
            >
              Iniciar sesión
            </button>
          </p>
        </div>
      </section>
      <NotificationModal
        errorMessage={errorMessage}
        onClose={() => setErrorMessage('')}
      />
    </AuthLayout>
  )
}

interface TextFieldProps {
  label: string
  placeholder: string
  autoComplete: string
  registration: UseFormRegisterReturn
  error?: string
  hint?: string
  type?: string
}

function TextField({
  label,
  placeholder,
  autoComplete,
  registration,
  error,
  hint,
  type = 'text',
}: TextFieldProps) {
  const id = registration.name
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...registration}
      />
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
      {!error && hint && (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </label>
  )
}
