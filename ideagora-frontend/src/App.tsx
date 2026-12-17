import { useEffect, useState } from 'react'
import { RegisterPage } from './features/auth/pages/register-page'
import { VerifyEmailPage } from './features/auth/pages/verify-email-page'
import { AcceptAdminInvitationPage } from './features/auth/pages/accept-admin-invitation-page'
import { LoginPage } from './features/auth/pages/login-page'
import { ForgotPasswordPage } from './features/auth/pages/forgot-password-page'
import { ResetPasswordPage } from './features/auth/pages/reset-password-page'
import { UniversityAdminPage } from './features/universities/pages/university-admin-page'
import { AcademicStructureAdminPage } from './features/universities/pages/academic-structure-admin-page'
import { UserManagementPage } from './features/administration/pages/user-management-page'
import { AdminDashboardPage } from './features/administration/pages/admin-dashboard-page'
import { AdminReportsPage } from './features/administration/pages/admin-reports-page'
import { MyProfilePage } from './features/profile/pages/my-profile-page'
import { DirectorProfilePage } from './features/profiles/pages/director-profile-page'
import { DirectorProfileReviewPage } from './features/profiles/pages/director-profile-review-page'
import { ExplorePage } from './features/home/pages/explore-page'
import { WelcomePage } from './features/home/pages/welcome-page'
import { AboutPage } from './features/home/pages/about-page'
import { PublicProjectPage } from './features/projects/pages/public-project-page'
import { MyProjectsPage } from './features/projects/pages/my-projects-page'
import { FavoritesPage } from './features/projects/pages/favorites-page'
import { InvitationsPage } from './features/projects/pages/invitations-page'
import { ProjectWorkspacePage } from './features/projects/pages/project-workspace-page'
import { authApi } from './features/auth/api/auth-api'
import { setAccessToken } from './shared/api/api-client'
import type { AuthSession, AuthenticatedUser } from './features/auth/types/auth-types'
import './App.css'

let restoreSessionPromise: Promise<AuthSession> | null = null

function restoreSession(): Promise<AuthSession> {
  restoreSessionPromise ??= authApi.refresh().finally(() => {
    restoreSessionPromise = null
  })
  return restoreSessionPromise
}

function normalizePath(path: string): string {
  const pathname = path.split('#')[0] || '/'
  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}

function isExplorePath(path: string): boolean {
  return path === '/explorar' || path === '/projects'
}

function publicProjectId(path: string): string | null {
  const match = path.match(/^\/(?:proyectos|projects)\/([^/]+)$/)
  return match?.[1] ?? null
}

function privateProjectId(path: string): string | null {
  const match = path.match(/^\/mis-proyectos\/([^/]+)$/)
  return match?.[1] ?? null
}

function isLoginPath(path: string): boolean {
  return path === '/login' || path === '/iniciar-sesion'
}

function isRegisterPath(path: string): boolean {
  return path === '/register' || path === '/registro'
}

function isDirectorProfilePath(path: string): boolean {
  return path === '/director/profile' || path === '/perfil/hoja-de-vida'
}

function adminHomeFor(role: AuthenticatedUser['role']): string {
  return role === 'ADMIN_GLOBAL' ? '/admin/global' : '/admin/university'
}

function routeForRole(role: AuthenticatedUser['role']): string {
  if (role === 'ADMIN_GLOBAL' || role === 'ADMIN_LOCAL') return adminHomeFor(role)
  return '/explorar'
}

function resolvePathForUser(
  user: AuthenticatedUser,
  path: string,
): string {
  const normalized = normalizePath(path)
  const isAdmin = user.role === 'ADMIN_GLOBAL' || user.role === 'ADMIN_LOCAL'

  if (
    normalized === '/recuperar-contrasena' ||
    normalized === '/restablecer-contrasena'
  ) {
    return normalized
  }

  if (normalized === '/perfil/ascender-director') {
    if (user.role === 'STUDENT') return normalized
    return user.role === 'DIRECTOR' ? '/director/profile' : '/perfil'
  }

  if (normalized === '/perfil') return '/perfil'

  if (privateProjectId(normalized)) {
    return user.role === 'STUDENT' || user.role === 'DIRECTOR'
      ? normalized
      : '/home'
  }

  if (publicProjectId(normalized)) return normalized

  if (isAdmin) {
    if (normalized.startsWith('/admin')) {
      if (normalized === '/admin/users' || normalized === '/admin/usuarios') {
        return '/admin/users'
      }
      if (
        normalized === '/admin/dashboard' ||
        normalized === '/admin/reports'
      ) {
        return normalized
      }
      if (
        user.role === 'ADMIN_LOCAL' &&
        (normalized === '/admin/director-reviews' ||
          normalized === '/admin/validar-directores')
      ) {
        return '/admin/director-reviews'
      }
      return adminHomeFor(user.role)
    }
    if (normalized === '/' || normalized === '/quienes-somos') return normalized
    if (isExplorePath(normalized)) return '/explorar'
    if (
      normalized === '/mis-proyectos' ||
      normalized === '/favoritos' ||
      normalized === '/invitaciones'
    ) {
      return '/home'
    }
    return adminHomeFor(user.role)
  }

  if (
    normalized === '/mis-proyectos' ||
    normalized === '/favoritos' ||
    normalized === '/invitaciones'
  ) {
    return normalized
  }
  if (isExplorePath(normalized)) return '/explorar'
  if (normalized === '/' || normalized === '/quienes-somos') {
    return normalized
  }
  if (normalized === '/home') {
    return '/explorar'
  }
  if (isDirectorProfilePath(normalized)) {
    return user.role === 'DIRECTOR' ? '/director/profile' : '/explorar'
  }
  if (isLoginPath(normalized) || isRegisterPath(normalized)) {
    return '/explorar'
  }
  return '/explorar'
}

function App() {
  const verificationToken = new URLSearchParams(window.location.search).get(
    'verify',
  )
  const adminInvitationToken = new URLSearchParams(
    window.location.search,
  ).get('admin-setup')
  const passwordResetToken = new URLSearchParams(
    window.location.search,
  ).get('token')
  const [user, setUser] = useState<AuthenticatedUser | null>(null)
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname),
  )
  const [isRestoring, setIsRestoring] = useState(
    () => !verificationToken && !adminInvitationToken,
  )
  const [notice, setNotice] = useState('')

  const navigate = (path: string) => {
    const [pathnamePart, hash] = path.split('#')
    const normalized = normalizePath(pathnamePart || '/')
    window.history.replaceState({}, '', path)
    setCurrentPath(normalized)
    if (hash) {
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }, 80)
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  useEffect(() => {
    if (verificationToken || adminInvitationToken) return

    let active = true
    void restoreSession()
      .then((session) => {
        if (!active) return
        setAccessToken(session.accessToken)
        setUser(session.user)
        const path = resolvePathForUser(session.user, window.location.pathname)
        window.history.replaceState({}, '', path)
        setCurrentPath(path)
      })
      .catch(() => {
        setAccessToken(null)
      })
      .finally(() => {
        if (active) setIsRestoring(false)
      })

    return () => {
      active = false
    }
  }, [adminInvitationToken, verificationToken])

  const handleLogin = (session: AuthSession) => {
    setAccessToken(session.accessToken)
    setUser(session.user)
    setNotice('')
    navigate(routeForRole(session.user.role))
  }

  const handleProfileUpdated = (updatedUser: AuthenticatedUser) => {
    if (user && updatedUser.role !== user.role) {
      void authApi
        .refresh()
        .then((session) => {
          setAccessToken(session.accessToken)
          setUser(session.user)
        })
        .catch(() => {
          setNotice(
            'Tu rol se actualizó, pero no se pudo renovar la sesión. Inicia sesión nuevamente.',
          )
          setAccessToken(null)
          setUser(null)
          navigate('/iniciar-sesion')
        })
      return
    }
    setUser(updatedUser)
  }

  const handleLogout = async () => {
    setNotice('')
    try {
      await authApi.logout()
    } catch {
      setNotice(
        'No se pudo confirmar el cierre con el servidor. Vuelve a iniciar sesión.',
      )
    } finally {
      setAccessToken(null)
      setUser(null)
      navigate('/iniciar-sesion')
    }
  }

  const requireAuth = () => {
    setNotice('Inicia sesión con tu cuenta para continuar con esta acción.')
    navigate('/iniciar-sesion')
  }

  const isProjectAreaPath =
    currentPath === '/mis-proyectos' ||
    currentPath === '/favoritos' ||
    currentPath === '/invitaciones' ||
    Boolean(privateProjectId(currentPath))

  if (verificationToken) {
    return <VerifyEmailPage token={verificationToken} onNavigate={navigate} />
  }

  if (adminInvitationToken) {
    return (
      <AcceptAdminInvitationPage
        token={adminInvitationToken}
        onNavigate={navigate}
      />
    )
  }

  if (currentPath === '/recuperar-contrasena') {
    return <ForgotPasswordPage onNavigate={navigate} />
  }

  if (currentPath === '/restablecer-contrasena') {
    return (
      <ResetPasswordPage
        token={passwordResetToken}
        onNavigate={navigate}
      />
    )
  }

  if (isRestoring) {
    return (
      <div className="app-loading">
        <div className="status-card" role="status">
          Comprobando tu sesión…
        </div>
      </div>
    )
  }

  if (user) {
    if (currentPath === '/perfil') {
      return (
        <MyProfilePage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
          onProfileUpdated={handleProfileUpdated}
        />
      )
    }

    const workspaceProjectId = privateProjectId(currentPath)
    if (
      workspaceProjectId &&
      (user.role === 'STUDENT' || user.role === 'DIRECTOR')
    ) {
      return (
        <ProjectWorkspacePage
          projectId={workspaceProjectId}
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (
      (user.role === 'STUDENT' || user.role === 'DIRECTOR') &&
      currentPath === '/favoritos'
    ) {
      return (
        <FavoritesPage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (
      (user.role === 'STUDENT' || user.role === 'DIRECTOR') &&
      currentPath === '/invitaciones'
    ) {
      return (
        <InvitationsPage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (
      currentPath === '/mis-proyectos' &&
      (user.role === 'STUDENT' || user.role === 'DIRECTOR')
    ) {
      return (
        <MyProjectsPage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    const projectId = publicProjectId(currentPath)
    if (projectId) {
      return (
        <PublicProjectPage
          projectId={projectId}
          onNavigate={navigate}
          onRequireAuth={requireAuth}
          user={user}
          onLogout={handleLogout}
        />
      )
    }

    if (isExplorePath(currentPath)) {
      return (
        <ExplorePage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (currentPath === '/quienes-somos') {
      return (
        <AboutPage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (currentPath === '/') {
      return (
        <WelcomePage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (currentPath === '/home') {
      if (user.role === 'ADMIN_GLOBAL') {
        return (
          <UniversityAdminPage
            administratorName={`${user.firstName} ${user.lastName}`}
            onLogout={handleLogout}
            onNavigate={navigate}
          />
        )
      }
      if (user.role === 'ADMIN_LOCAL') {
        return (
          <AcademicStructureAdminPage
            administratorName={`${user.firstName} ${user.lastName}`}
            onLogout={handleLogout}
            onNavigate={navigate}
          />
        )
      }
      if (user.role === 'STUDENT' || user.role === 'DIRECTOR') {
        return (
          <ExplorePage
            user={user}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
    }

    if (currentPath === '/director/profile' && user.role === 'DIRECTOR') {
      return (
        <DirectorProfilePage
          user={user}
          directorName={`${user.firstName} ${user.lastName}`}
          onBack={() => navigate('/explorar')}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (
      currentPath === '/perfil/ascender-director' &&
      user.role === 'STUDENT'
    ) {
      return (
        <DirectorProfilePage
          user={user}
          directorName={`${user.firstName} ${user.lastName}`}
          onBack={() => navigate('/perfil')}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    if (user.role === 'ADMIN_GLOBAL') {
      if (currentPath === '/admin/dashboard') {
        return (
          <AdminDashboardPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      if (currentPath === '/admin/reports') {
        return (
          <AdminReportsPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      if (currentPath === '/admin/users') {
        return (
          <UserManagementPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      return (
        <UniversityAdminPage
          administratorName={`${user.firstName} ${user.lastName}`}
          onLogout={handleLogout}
          onNavigate={navigate}
        />
      )
    }

    if (user.role === 'ADMIN_LOCAL') {
      if (currentPath === '/admin/dashboard') {
        return (
          <AdminDashboardPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      if (currentPath === '/admin/reports') {
        return (
          <AdminReportsPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      if (currentPath === '/admin/users') {
        return (
          <UserManagementPage
            role={user.role}
            userName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      if (currentPath === '/admin/director-reviews') {
        return (
          <DirectorProfileReviewPage
            administratorName={`${user.firstName} ${user.lastName}`}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        )
      }
      return (
        <AcademicStructureAdminPage
          administratorName={`${user.firstName} ${user.lastName}`}
          onLogout={handleLogout}
          onNavigate={navigate}
        />
      )
    }

    if (user.role === 'STUDENT') {
      return (
        <ExplorePage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
        />
      )
    }

    return (
      <ExplorePage
        user={user}
        onNavigate={navigate}
        onLogout={handleLogout}
      />
    )
  }

  if (isExplorePath(currentPath)) {
    return (
      <ExplorePage
        onNavigate={navigate}
      />
    )
  }

  if (currentPath === '/recuperar-contrasena') {
    return <ForgotPasswordPage onNavigate={navigate} />
  }

  if (currentPath === '/restablecer-contrasena') {
    return (
      <ResetPasswordPage
        token={passwordResetToken}
        onNavigate={navigate}
      />
    )
  }

  const projectId = publicProjectId(currentPath)
  if (projectId) {
    return (
      <PublicProjectPage
        projectId={projectId}
        onNavigate={navigate}
        onRequireAuth={requireAuth}
      />
    )
  }

  if (currentPath === '/quienes-somos') {
    return <AboutPage onNavigate={navigate} />
  }

  if (isRegisterPath(currentPath)) {
    return <RegisterPage onNavigate={navigate} />
  }

  if (
    isLoginPath(currentPath) ||
    currentPath === '/home' ||
    currentPath === '/verificar-correo' ||
    currentPath === '/perfil' ||
    isDirectorProfilePath(currentPath) ||
    currentPath.startsWith('/admin') ||
    isProjectAreaPath
  ) {
    return (
      <LoginPage
        onLogin={handleLogin}
        onNavigate={navigate}
        notice={
          isProjectAreaPath
            ? 'Inicia sesión con una cuenta de estudiante o director para continuar.'
            : notice
        }
      />
    )
  }

  return <WelcomePage onNavigate={navigate} />
}

export default App
