import { useEffect, useState } from 'react'
import {
  AcceptAdminInvitationPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from '../pages/auth'
import { AdminDashboardPage, AdminProfilePage, AdminReportsPage, UserManagementPage } from '../pages/administration'
import { AboutPage, ExplorePage, WelcomePage } from '../pages/home'
import { MyProfilePage } from '../pages/profile'
import { DirectorProfilePage, DirectorProfileReviewPage } from '../pages/profiles'
import {
  FavoritesPage,
  InvitationsPage,
  MyProjectsPage,
  ProjectWorkspacePage,
  PublicProjectPage,
} from '../pages/projects'
import {
  AcademicStructureAdminPage,
  UniversityAdminPage,
} from '../pages/universities'
import { authApi } from '../features/auth'
import { setAccessToken } from '../shared/api/api-client'
import { ConfirmationProvider } from '../shared/ui/confirmation-dialog'
import { subscribeToSessionExpiration } from '../shared/auth/session-expiration'
import { useBrowserNavigation } from '../shared/navigation/use-browser-navigation'
import {
  isDirectorProfilePath,
  isExplorePath,
  isLoginPath,
  isRegisterPath,
  privateProjectId,
  publicProjectId,
  resolvePathForUser,
  routeForRole,
} from './navigation/route-resolution'
import type { AuthSession, AuthenticatedUser } from '../entities/user'
import type { AdminWorkspaceRole } from '../entities/user'
import './App.css'

let restoreSessionPromise: Promise<AuthSession> | null = null

function isAdministrator(
  user: AuthenticatedUser,
): user is AuthenticatedUser & { role: AdminWorkspaceRole } {
  return user.role === 'ADMIN_GLOBAL' || user.role === 'ADMIN_LOCAL'
}

function restoreSession(): Promise<AuthSession> {
  restoreSessionPromise ??= authApi.refresh().finally(() => {
    restoreSessionPromise = null
  })
  return restoreSessionPromise
}

function AppContent() {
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
  const { currentPath, navigate, replacePath } = useBrowserNavigation()
  const [isRestoring, setIsRestoring] = useState(
    () => !verificationToken && !adminInvitationToken,
  )
  const [notice, setNotice] = useState('')

  useEffect(
    () =>
      subscribeToSessionExpiration(() => {
        setUser(null)
        setNotice('Tu sesión expiró. Inicia sesión nuevamente.')
        navigate('/iniciar-sesion')
      }),
    [navigate],
  )

  useEffect(() => {
    if (verificationToken || adminInvitationToken) return

    let active = true
    void restoreSession()
      .then((session) => {
        if (!active) return
        setAccessToken(session.accessToken)
        setUser(session.user)
        const path = resolvePathForUser(session.user, window.location.pathname)
        replacePath(path)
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
  }, [adminInvitationToken, replacePath, verificationToken])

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
    if (
      isAdministrator(user) &&
      (currentPath === '/admin/profile' || currentPath === '/perfil')
    ) {
      return (
        <AdminProfilePage
          user={user}
          onNavigate={navigate}
          onLogout={handleLogout}
          onProfileUpdated={handleProfileUpdated}
        />
      )
    }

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
        onNoticeClose={() => setNotice('')}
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

export default function App() {
  return (
    <ConfirmationProvider>
      <AppContent />
    </ConfirmationProvider>
  )
}
