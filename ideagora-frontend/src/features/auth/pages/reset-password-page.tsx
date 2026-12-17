import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { ArrowRight, KeyRound, ShieldAlert } from 'lucide-react'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { authApi } from '../api/auth-api'
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '../schemas/reset-password-schema'
import { AuthLayout } from '../components/auth-layout'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { PasswordField } from '../components/password-field'
import { PasswordStrengthIndicator } from '../components/password-strength-indicator'

interface ResetPasswordPageProps {
  token: string | null
  onNavigate: (path: string) => void
}

export function ResetPasswordPage({
  token,
  onNavigate,
}: ResetPasswordPageProps) {
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
    mode: 'onTouched',
  })
  const password = useWatch({ control: form.control, name: 'password' })

  const submit = form.handleSubmit(async (values) => {
    if (!token) return
    setErrorMessage('')
    setIsLoading(true)
    try {
      const result = await authApi.resetPassword(token, values.password)
      setMessage(result.message)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'El enlace no es válido o expiró. Solicita uno nuevo.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  })

  return (
    <AuthLayout
      currentPath="/restablecer-contrasena"
      onNavigate={onNavigate}
      eyebrow="Seguridad de tu cuenta"
      title="Una contraseña nueva, un nuevo comienzo."
      description="Define una contraseña segura para volver a tu comunidad académica."
    >
      <section className="auth-main">
        <div className="auth-card">
          {!token ? (
            <>
              <div className="status-icon status-icon-error" aria-hidden="true">
                <ShieldAlert size={22} />
              </div>
              <p className="eyebrow">Enlace no válido</p>
              <h2>No encontramos tu token</h2>
              <p className="card-intro">
                Abre el enlace completo que enviamos a tu correo o solicita uno
                nuevo.
              </p>
              <button
                className="button button-primary button-block"
                type="button"
                onClick={() => onNavigate('/recuperar-contrasena')}
              >
                Solicitar un nuevo enlace
              </button>
            </>
          ) : message ? (
            <>
              <div className="status-icon status-icon-success" aria-hidden="true">
                <KeyRound size={22} />
              </div>
              <p className="eyebrow">Contraseña actualizada</p>
              <h2>Ya puedes ingresar</h2>
              <p className="card-intro">{message}</p>
              <button
                className="button button-primary button-block"
                type="button"
                onClick={() => onNavigate('/iniciar-sesion')}
              >
                Ir a iniciar sesión
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <p className="eyebrow">Nueva contraseña</p>
              <h2>Restablecer contraseña</h2>
              <p className="card-intro">
                Usa al menos 8 caracteres con una mayúscula, una minúscula y un
                número.
              </p>
              <form onSubmit={submit} noValidate>
                <PasswordField
                  label="Nueva contraseña"
                  autoComplete="new-password"
                  placeholder="Crea una contraseña segura"
                  registration={form.register('password')}
                  error={form.formState.errors.password?.message}
                />
                <PasswordStrengthIndicator password={password} />
                <PasswordField
                  label="Confirmar contraseña"
                  autoComplete="new-password"
                  placeholder="Repite tu contraseña"
                  registration={form.register('confirmPassword')}
                  error={form.formState.errors.confirmPassword?.message}
                />
                <button
                  className="button button-primary button-block"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? 'Actualizando…' : 'Actualizar contraseña'}
                </button>
              </form>
              <p className="auth-link">
                <button
                  className="auth-inline-link"
                  type="button"
                  onClick={() => onNavigate('/recuperar-contrasena')}
                >
                  Solicitar un nuevo enlace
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
