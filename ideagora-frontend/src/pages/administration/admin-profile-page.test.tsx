import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { profileApi } from '../../features/profile'
import type { MyProfile } from '../../features/profile'
import { AdminProfilePage } from './admin-profile-page'

vi.mock('../../features/profile', async (importOriginal) => ({ ...(await importOriginal()),
  profileApi: {
    get: vi.fn(),
    listInterests: vi.fn(),
    update: vi.fn(),
  },
}))

vi.mock('../../features/notifications', async (importOriginal) => ({ ...(await importOriginal()),
  notificationsApi: {
    list: vi.fn().mockResolvedValue({ items: [], unreadCount: 0 }),
    markRead: vi.fn(),
    markAllRead: vi.fn(),
  },
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function makeProfile(): MyProfile {
  return {
    id: 'admin-id',
    email: 'admin@example.edu',
    firstName: 'Ada',
    lastName: 'Lovelace',
    phone: null,
    jobTitle: 'Administradora',
    avatarUrl: null,
    role: 'ADMIN_LOCAL',
    status: 'ACTIVE',
    universityId: 'university-id',
    universityName: 'Universidad de ejemplo',
    campusId: 'campus-id',
    campusName: 'Sede central',
    facultyId: 'faculty-id',
    facultyName: 'Facultad de ejemplo',
    careerId: 'career-id',
    careerName: 'Carrera de ejemplo',
    interests: [{ id: 'interest-id', name: 'Robótica' }],
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('AdminProfilePage', () => {
  it('uses the administration workspace without academic profile fields', async () => {
    vi.mocked(profileApi.get).mockResolvedValue(makeProfile())

    render(
      <AdminProfilePage
        user={{
          id: 'admin-id',
          email: 'admin@example.edu',
          firstName: 'Ada',
          lastName: 'Lovelace',
          role: 'ADMIN_LOCAL',
        }}
        onNavigate={vi.fn()}
        onLogout={vi.fn()}
      />,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Información de la cuenta',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Administrador local').length).toBeGreaterThan(0)
    expect(screen.queryByText('Universidad')).not.toBeInTheDocument()
    expect(screen.queryByText('Facultad')).not.toBeInTheDocument()
    expect(screen.queryByText('Carrera')).not.toBeInTheDocument()
    expect(screen.queryByText('Robótica')).not.toBeInTheDocument()
    expect(profileApi.listInterests).not.toHaveBeenCalled()
  })
})
