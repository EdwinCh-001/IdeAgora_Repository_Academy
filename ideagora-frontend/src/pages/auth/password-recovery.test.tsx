import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { authApi } from '../../features/auth'
import { resetPasswordSchema } from '../../features/auth'
import { ForgotPasswordPage } from './forgot-password-page'
import { ResetPasswordPage } from './reset-password-page'

vi.mock('../../features/auth', async (importOriginal) => ({ ...(await importOriginal()),
  authApi: {
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('password recovery pages', () => {
  it('shows the generic confirmation after requesting a reset link', async () => {
    vi.mocked(authApi.forgotPassword).mockResolvedValue({
      message: 'Si el correo corresponde a una cuenta activa, recibirás un enlace.',
    })
    const user = userEvent.setup()

    render(<ForgotPasswordPage onNavigate={vi.fn()} />)
    await user.type(
      screen.getByLabelText('Correo institucional'),
      'student@university.edu',
    )
    await user.click(
      screen.getByRole('button', { name: 'Enviar enlace de recuperación' }),
    )

    expect(await screen.findByText(/Solicitud recibida/)).toBeInTheDocument()
    expect(
      screen.getByText(/Si el correo corresponde a una cuenta activa/),
    ).toBeInTheDocument()
  })

  it('explains how to request a new link when the reset token is missing', () => {
    render(<ResetPasswordPage token={null} onNavigate={vi.fn()} />)

    expect(screen.getByText('No encontramos tu token')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Solicitar un nuevo enlace' }),
    ).toBeInTheDocument()
  })

  it('rejects weak passwords in the reset form schema', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'weak',
        confirmPassword: 'weak',
      }).success,
    ).toBe(false)
  })
})
