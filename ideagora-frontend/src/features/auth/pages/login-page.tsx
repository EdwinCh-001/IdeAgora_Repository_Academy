import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { authApi } from '../api/auth-api'
import { loginSchema, type LoginFormValues } from '../schemas/login-schema'
import type { AuthSession } from '../types/auth-types'
import { AuthLayout } from '../components/auth-layout'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { PasswordField } from '../components/password-field'

interface LoginPageProps {
  onLogin: (session: AuthSession) => void
  onNavigate: (path: string) => void
  notice?: string
}

export function LoginPage({ onLogin, onNavigate, notice }: LoginPageProps) {
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  })

  const submit = form.handleSubmit(async (credentials) => {
    setErrorMessage('')
    setIsLoading(true)
    try {
      onLogin(await authApi.login(credentials))
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo iniciar sesión. Inténtalo de nuevo.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  })

  return (
    <AuthLayout
      currentPath="/iniciar-sesion"
      onNavigate={onNavigate}
      eyebrow="Ideas que conectan"
      title="Tu comunidad académica te espera."
      description="Inicia sesión para continuar colaborando en proyectos e iniciativas universitarias."
    >
      <section className="auth-main">
        <div className="auth-card">
          <p className="eyebrow">Qué bueno verte</p>
          <h2>Iniciar sesión</h2>
          <p className="card-intro">
            Ingresa con las credenciales de tu cuenta institucional de IdeAgora.
          </p>
          {notice && (
            <p className="form-error" role="status">
              {notice}
            </p>
          )}
          <form onSubmit={submit} noValidate>
            <label className="field" htmlFor="login-email">
              <span className="field-label">Correo institucional</span>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="nombre@universidad.edu.ec"
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register('email')}
              />
              {form.formState.errors.email?.message && (
                <span className="field-error">
                  {form.formState.errors.email.message}
                </span>
              )}
            </label>
            <PasswordField
              label="Contraseña"
              autoComplete="current-password"
              placeholder="Tu contraseña"
              registration={form.register('password')}
              error={form.formState.errors.password?.message}
            />
            <div className="auth-form-row">
              <button
                className="auth-inline-link"
                type="button"
                onClick={() => onNavigate('/recuperar-contrasena')}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </div>
            <button
              className="button button-primary button-block"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>
          <p className="auth-link">
            ¿No tienes una cuenta?{' '}
            <button
              className="auth-inline-link"
              type="button"
              onClick={() => onNavigate('/registro')}
            >
              Regístrate aquí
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
