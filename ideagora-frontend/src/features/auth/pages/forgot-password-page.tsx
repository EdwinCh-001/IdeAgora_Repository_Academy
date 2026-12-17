import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { authApi } from '../api/auth-api'
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '../schemas/forgot-password-schema'
import { AuthLayout } from '../components/auth-layout'
import { NotificationModal } from '../../../shared/ui/notification-modal'

interface ForgotPasswordPageProps {
  onNavigate: (path: string) => void
}

export function ForgotPasswordPage({
  onNavigate,
}: ForgotPasswordPageProps) {
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  })

  const submit = form.handleSubmit(async ({ email }) => {
    setErrorMessage('')
    setIsLoading(true)
    try {
      const result = await authApi.forgotPassword(email)
      setMessage(result.message)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo procesar la solicitud. Inténtalo de nuevo.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  })

  return (
    <AuthLayout
      currentPath="/recuperar-contrasena"
      onNavigate={onNavigate}
      eyebrow="Recupera tu acceso"
      title="Volver a entrar es posible."
      description="Enviaremos un enlace seguro al correo institucional asociado a tu cuenta."
    >
      <section className="auth-main">
        <div className="auth-card">
          {message ? (
            <>
              <div className="status-icon status-icon-success" aria-hidden="true">
                <MailCheck size={22} />
              </div>
              <p className="eyebrow">Solicitud recibida</p>
              <h2>Revisa tu correo</h2>
              <p className="card-intro">{message}</p>
              <button
                className="button button-primary button-block"
                type="button"
                onClick={() => onNavigate('/iniciar-sesion')}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Volver a iniciar sesión
              </button>
            </>
          ) : (
            <>
              <p className="eyebrow">Recuperación de contraseña</p>
              <h2>¿Olvidaste tu contraseña?</h2>
              <p className="card-intro">
                Ingresa tu correo institucional. Por seguridad, te confirmaremos
                la solicitud sin revelar si la cuenta existe.
              </p>
              <form onSubmit={submit} noValidate>
                <label className="field" htmlFor="forgot-email">
                  <span className="field-label">Correo institucional</span>
                  <input
                    id="forgot-email"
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
                <button
                  className="button button-primary button-block"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? 'Enviando…' : 'Enviar enlace de recuperación'}
                </button>
              </form>
              <p className="auth-link">
                <button
                  className="auth-inline-link"
                  type="button"
                  onClick={() => onNavigate('/iniciar-sesion')}
                >
                  Volver a iniciar sesión
                </button>
              </p>
            </>
          )}
        </div>
      </section>
      <NotificationModal
        errorMessage={errorMessage}
        onClose={() => setErrorMessage('')}
      />
    </AuthLayout>
  )
}
