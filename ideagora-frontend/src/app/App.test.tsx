import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import App from './App'
import { authApi } from '../features/auth'
import { notifySessionExpired } from '../shared/auth/session-expiration'

vi.mock('../features/auth', async (importOriginal) => ({ ...(await importOriginal()),
  authApi: {
    refresh: vi.fn(),
  },
}))

vi.mock('../pages/profile/my-profile-page', () => ({
  MyProfilePage: () => <div data-testid="private-profile">Private profile</div>,
}))

vi.mock('../pages/administration/admin-profile-page', () => ({
  AdminProfilePage: () => (
    <div data-testid="admin-profile">Administrator profile</div>
  ),
}))

vi.mock('../pages/auth/login-page', () => ({
  LoginPage: ({ notice }: { notice?: string }) => (
    <div data-testid="login-page">{notice}</div>
  ),
}))

beforeEach(() => {
  window.history.replaceState({}, '', '/perfil')
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
  vi.mocked(authApi.refresh).mockResolvedValue({
    accessToken: 'access-token',
    user: {
      id: 'student-id',
      email: 'student@example.edu',
      firstName: 'Ada',
      lastName: 'Lovelace',
      role: 'STUDENT',
    },
  })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('App session lifecycle', () => {
  it('clears the authenticated view and navigates to login after refresh failure', async () => {
    render(<App />)

    expect(await screen.findByTestId('private-profile')).toBeInTheDocument()

    act(() => notifySessionExpired())

    expect(screen.queryByTestId('private-profile')).not.toBeInTheDocument()
    expect(screen.getByTestId('login-page')).toHaveTextContent(
      'Tu sesión expiró. Inicia sesión nuevamente.',
    )
    expect(window.location.pathname).toBe('/iniciar-sesion')
  })

  it('opens the separate administrator profile module', async () => {
    window.history.replaceState({}, '', '/perfil')
    vi.mocked(authApi.refresh).mockResolvedValue({
      accessToken: 'access-token',
      user: {
        id: 'admin-id',
        email: 'admin@example.edu',
        firstName: 'Ada',
        lastName: 'Lovelace',
        role: 'ADMIN_GLOBAL',
      },
    })

    render(<App />)

    expect(await screen.findByTestId('admin-profile')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/admin/profile')
    expect(screen.queryByTestId('private-profile')).not.toBeInTheDocument()
  })
})
