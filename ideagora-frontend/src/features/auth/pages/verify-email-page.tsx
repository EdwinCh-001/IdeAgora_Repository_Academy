import { useState } from 'react'
import { ArrowRight, MailCheck } from 'lucide-react'
import { authApi } from '../api/auth-api'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { AuthLayout } from '../components/auth-layout'
import { NotificationModal } from '../../../shared/ui/notification-modal'

interface VerifyEmailPageProps {
  token: string
  onNavigate: (path: string) => void
}

export function VerifyEmailPage({ token, onNavigate }: VerifyEmailPageProps) {
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [email, setEmail] = useState('')
  const [resendMessage, setResendMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const verify = async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      const result = await authApi.verifyEmail(token)
      setMessage(result.message)
      window.history.replaceState({}, '', window.location.pathname)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo verificar el correo. Solicita un nuevo enlace.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  const resend = async () => {
    setIsLoading(true)
    setErrorMessage('')
    setResendMessage('')
    try {
      const result = await authApi.resendVerification(email)
      setResendMessage(result.message)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudo enviar un nuevo enlace. Inténtalo más tarde.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout
      currentPath="/verificar-correo"
      onNavigate={onNavigate}
      eyebrow="Bienvenido/a"
      title="Tu comunidad académica te espera."
      description="Confirma tu correo para activar tu cuenta y comenzar."
    >
      <section className="auth-main">
        <div className="auth-card auth-verification-card">
          <div
            className={`status-icon${message ? ' status-icon-success' : ' status-icon-accent'}`}
            aria-hidden="true"
          >
            <MailCheck size={24} />
          </div>
          <p className="eyebrow">Verificación de correo</p>
          <h2>{message ? '¡Cuenta activada!' : 'Activa tu cuenta'}</h2>
          <p className="card-intro" role="status">
            {message ||
              'Confirma que esta dirección de correo institucional te pertenece.'}
          </p>
          {!message && (
            <>
              <div className="button-row">
                <button
                  className="button button-primary button-block"
                  type="button"
                  onClick={verify}
                  disabled={isLoading || token.length !== 64}
                >
                  {isLoading ? 'Verificando…' : 'Verificar correo'}
                </button>
              </div>
              <div className="resend-section">
                <label className="field" htmlFor="resend-email">
                  <span className="field-label">¿Necesitas otro enlace?</span>
                  <input
                    id="resend-email"
                    type="email"
                    autoComplete="email"
                    placeholder="nombre@universidad.edu.ec"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <button
                  className="button button-secondary button-block"
                  type="button"
                  onClick={resend}
                  disabled={isLoading || !email.includes('@')}
                >
                  Enviar nuevo enlace
                </button>
                {resendMessage && (
                  <p className="field-hint auth-info" role="status">
                    {resendMessage}
                  </p>
                )}
              </div>
            </>
          )}
          {message && (
            <button
              className="button button-primary button-block"
              type="button"
              onClick={() => onNavigate('/iniciar-sesion')}
            >
              Ir a iniciar sesión
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
          {token.length !== 64 && !errorMessage && (
            <p className="field-error">El enlace de verificación no es válido.</p>
          )}
          <p className="auth-link">
            <button
              className="auth-inline-link"
              type="button"
              onClick={() => onNavigate('/iniciar-sesion')}
            >
              Volver a iniciar sesión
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
