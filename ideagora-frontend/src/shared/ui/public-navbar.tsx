import { useEffect, useRef, useState } from 'react'
import {
  Bookmark,
  ChevronDown,
  Compass,
  FileUser,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  UserRound,
  X,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../features/auth/types/auth-types'
import { NotificationBell } from '../../features/notifications/components/notification-bell'
import { BrandLogo } from './brand'

interface PublicNavbarProps {
  currentPath: string
  user?: AuthenticatedUser | null
  onNavigate: (path: string) => void
  onLogout?: () => Promise<void>
  variant?: 'public' | 'auth'
}

const roleLabels: Record<AuthenticatedUser['role'], string> = {
  STUDENT: 'Estudiante',
  DIRECTOR: 'Director/a',
  ADMIN_LOCAL: 'Administrador local',
  ADMIN_GLOBAL: 'Administrador global',
}

function initials(user: AuthenticatedUser): string {
  const first = user.firstName.trim().charAt(0)
  const last = user.lastName.trim().charAt(0)
  return `${first}${last}`.toUpperCase() || 'IA'
}

function adminHome(role: AuthenticatedUser['role']): string {
  return role === 'ADMIN_GLOBAL' ? '/admin/global' : '/admin/university'
}

export function PublicNavbar({
  currentPath,
  user,
  onNavigate,
  onLogout,
  variant = 'public',
}: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menu, setMenu] = useState<'user' | null>(null)
  const actionsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menu) return

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        actionsRef.current &&
        !actionsRef.current.contains(event.target as Node)
      ) {
        setMenu(null)
      }
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    return () => document.removeEventListener('mousedown', closeOnOutsideClick)
  }, [menu])

  const go = (path: string) => {
    setMobileOpen(false)
    setMenu(null)
    onNavigate(path)
  }

  const goToServices = () => {
    setMobileOpen(false)
    onNavigate('/')
    window.setTimeout(() => {
      document.getElementById('servicios')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }, 80)
  }

  const navLinks = (
    <>
      {user &&
        (user.role === 'ADMIN_GLOBAL' || user.role === 'ADMIN_LOCAL') && (
          <button
            className={`nav-link${currentPath === '/home' ? ' is-active' : ''}`}
            type="button"
            onClick={() => go('/home')}
          >
            Mi inicio
          </button>
        )}
      {(user?.role === 'STUDENT' || user?.role === 'DIRECTOR') && (
        <button
          className={`nav-link${currentPath === '/mis-proyectos' ? ' is-active' : ''}`}
          type="button"
          onClick={() => go('/mis-proyectos')}
        >
          Mis proyectos
        </button>
      )}
      {(user?.role === 'STUDENT' || user?.role === 'DIRECTOR') && (
        <button
          className={`nav-link${currentPath === '/invitaciones' ? ' is-active' : ''}`}
          type="button"
          onClick={() => go('/invitaciones')}
        >
          Invitaciones
        </button>
      )}
      <button
        className={`nav-link${currentPath === '/explorar' || currentPath === '/projects' ? ' is-active' : ''}`}
        type="button"
        onClick={() => go('/explorar')}
      >
        Explorar
      </button>
      <button
        className={`nav-link${currentPath === '/quienes-somos' ? ' is-active' : ''}`}
        type="button"
        onClick={() => go('/quienes-somos')}
      >
        Quiénes somos
      </button>
      <button className="nav-link" type="button" onClick={goToServices}>
        Servicios
      </button>
    </>
  )

  return (
    <header className={`site-navbar${variant === 'auth' ? ' is-auth' : ''}`}>
      <div className="site-navbar-inner page-container">
        <a
          className="site-navbar-brand"
          href="/"
          aria-label="IdeAgora, inicio"
          onClick={(event) => {
            event.preventDefault()
            go('/')
          }}
        >
          <BrandLogo />
        </a>

        <nav className="site-navbar-links" aria-label="Navegación principal">
          {navLinks}
        </nav>

        <div className="site-navbar-actions" ref={actionsRef}>
          {user ? (
            <>
              <NotificationBell onNavigate={go} onOpen={() => setMenu(null)} />

              <div className="navbar-menu-wrap">
                <button
                  className="navbar-user-button"
                  type="button"
                  aria-haspopup="menu"  
                  aria-expanded={menu === 'user'}
                  onClick={() =>
                    setMenu((current) => (current === 'user' ? null : 'user'))
                  }
                >
                  <span className="avatar avatar-sm" aria-hidden="true">
                    {initials(user)}
                  </span>
                  <span className="navbar-user-copy">
                    <strong>{user.firstName}</strong>
                    <small>{roleLabels[user.role]}</small>
                  </span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {menu === 'user' && (
                  <div className="navbar-popover user-popover" role="menu">
                    <div className="navbar-popover-identity">
                      <span className="avatar" aria-hidden="true">
                        {initials(user)}
                      </span>
                      <span>
                        <strong>
                          {user.firstName} {user.lastName}
                        </strong>
                        <small>{user.email}</small>
                      </span>
                    </div>
                    <div className="navbar-popover-links">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => go('/perfil')}
                      >
                        <UserRound size={17} aria-hidden="true" />
                        Mi perfil
                      </button>
                      {(user.role === 'ADMIN_GLOBAL' ||
                        user.role === 'ADMIN_LOCAL') && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => go(adminHome(user.role))}
                        >
                          <LayoutDashboard size={17} aria-hidden="true" />
                          Panel administrativo
                        </button>
                      )}
                      {(user.role === 'STUDENT' ||
                        user.role === 'DIRECTOR') && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => go('/explorar')}
                        >
                          <Compass size={17} aria-hidden="true" />
                          Explorar proyectos
                        </button>
                      )}
                      {(user.role === 'STUDENT' ||
                        user.role === 'DIRECTOR') && (
                        <>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => go('/mis-proyectos')}
                          >
                            <FolderKanban size={17} aria-hidden="true" />
                            Mis proyectos
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => go('/favoritos')}
                          >
                            <Bookmark size={17} aria-hidden="true" />
                            Favoritos
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => go('/invitaciones')}
                          >
                            <Mail size={17} aria-hidden="true" />
                            Invitaciones
                          </button>
                        </>
                      )}
                      {user.role === 'DIRECTOR' && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => go('/director/profile')}
                        >
                          <FileUser size={17} aria-hidden="true" />
                          Hoja de vida
                        </button>
                      )}
                      {onLogout && (
                        <button
                          className="is-danger"
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenu(null)
                            void onLogout()
                          }}
                        >
                          <LogOut size={17} aria-hidden="true" />
                          Cerrar sesión
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <button
              className="button button-primary navbar-login"
              type="button"
              onClick={() => go('/iniciar-sesion')}
            >
              Iniciar sesión
            </button>
          )}

          <button
            className="navbar-mobile-toggle"
            type="button"
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((open) => !open)}
          >
            {mobileOpen ? (
              <X size={22} aria-hidden="true" />
            ) : (
              <Menu size={22} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="site-navbar-mobile">
          <nav aria-label="Navegación móvil">{navLinks}</nav>
          {!user && (
            <button
              className="button button-primary button-block"
              type="button"
              onClick={() => go('/iniciar-sesion')}
            >
              Iniciar sesión
            </button>
          )}
          {user && (
            <button
              className="button button-secondary button-block"
              type="button"
              onClick={() => go('/perfil')}
            >
              <UserRound size={16} aria-hidden="true" />
              Mi perfil
            </button>
          )}
          {user && onLogout && (
            <button
              className="button button-secondary button-block"
              type="button"
              onClick={() => {
                setMobileOpen(false)
                void onLogout()
              }}
            >
              <LogOut size={16} aria-hidden="true" />
              Cerrar sesión
            </button>
          )}
        </div>
      )}
    </header>
  )
}
