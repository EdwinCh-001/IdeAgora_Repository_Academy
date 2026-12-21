import { useState, type ReactNode } from 'react'
import {
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  Flag,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import { NotificationBell } from '../../features/notifications'
import type { AdminWorkspaceRole } from '../../entities/user'

export type AdminWorkspaceSection =
  | 'dashboard'
  | 'universities'
  | 'academic-structure'
  | 'director-review'
  | 'reports'
  | 'users'
  | 'profile'

interface AdminWorkspaceLink {
  id: AdminWorkspaceSection
  label: string
  path: string
  icon: LucideIcon
}

interface AdminWorkspaceProps {
  role: AdminWorkspaceRole
  roleLabel: string
  activeSection: AdminWorkspaceSection
  children: ReactNode
  userName?: string
  onNavigate: (path: string) => void
  onLogout?: () => Promise<void>
}

function navLinks(role: AdminWorkspaceRole): AdminWorkspaceLink[] {
  const management: AdminWorkspaceLink[] =
    role === 'ADMIN_GLOBAL'
      ? [
          {
            id: 'universities',
            label: 'Universidades',
            path: '/admin/global',
            icon: Building2,
          },
        ]
      : [
          {
            id: 'academic-structure',
            label: 'Estructura académica',
            path: '/admin/university',
            icon: BookOpenCheck,
          },
          {
            id: 'director-review',
            label: 'Validar directores',
            path: '/admin/director-reviews',
            icon: ClipboardCheck,
          },
        ]

  return [
    {
      id: 'dashboard',
      label: 'Panel de indicadores',
      path: '/admin/dashboard',
      icon: LayoutDashboard,
    },
    ...management,
    {
      id: 'reports',
      label: 'Denuncias y moderación',
      path: '/admin/reports',
      icon: Flag,
    },
    {
      id: 'users',
      label: 'Usuarios',
      path: '/admin/users',
      icon: UsersRound,
    },
  ]
}

function initials(name?: string): string {
  if (!name) return 'AD'
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase() || 'AD'
  )
}

export function AdminWorkspace({
  role,
  roleLabel,
  activeSection,
  children,
  userName,
  onNavigate,
  onLogout,
}: AdminWorkspaceProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const links = navLinks(role)
  const navigate = (path: string) =>
    onNavigate(path === '/perfil' ? '/admin/profile' : path)

  return (
    <div
      className={[
        'admin-workspace',
        isCollapsed ? 'is-collapsed' : '',
        isMobileOpen ? 'is-mobile-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <button
        className="admin-sidebar-scrim"
        type="button"
        aria-label="Cerrar menú de administración"
        onClick={() => setIsMobileOpen(false)}
      />
      <aside className="admin-sidebar">
        <div className="admin-sidebar-head">
          <a className="admin-brand" href="/" aria-label="Proyectos académicos, inicio">
            {!isCollapsed && (
              <span className="platform-label admin-brand-label">
                Proyectos académicos
              </span>
            )}
          </a>
          <button
            className="admin-sidebar-toggle"
            type="button"
            aria-label={isCollapsed ? 'Expandir menú' : 'Colapsar menú'}
            onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          >
            {isCollapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" />
            )}
          </button>
          <button
            className="admin-sidebar-close"
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setIsMobileOpen(false)}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="admin-sidebar-profile">
          <span className="avatar admin-avatar" aria-hidden="true">
            {initials(userName)}
          </span>
          <div className="admin-sidebar-profile-copy">
            <strong>{userName ?? 'Administración'}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>

        <nav className="admin-sidebar-nav" aria-label="Panel de administración">
          <span className="admin-sidebar-overline">Gestión</span>
          {links.map(({ id, label, path, icon: Icon }) => {
            const active = activeSection === id
            return (
              <button
                className={`admin-sidebar-link${active ? ' is-active' : ''}`}
                type="button"
                key={id}
                title={isCollapsed ? label : undefined}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  setIsMobileOpen(false)
                  onNavigate(path)
                }}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{label}</span>
              </button>
            )
          })}
          <span className="admin-sidebar-overline">Cuenta</span>
          <button
            className={`admin-sidebar-link${activeSection === 'profile' ? ' is-active' : ''}`}
            type="button"
            title={isCollapsed ? 'Mi perfil' : undefined}
            aria-current={activeSection === 'profile' ? 'page' : undefined}
            onClick={() => {
              setIsMobileOpen(false)
              navigate('/admin/profile')
            }}
          >
            <UserRound size={19} aria-hidden="true" />
            <span>Mi perfil</span>
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          {onLogout && (
            <button
              className="admin-logout"
              type="button"
              onClick={() => void onLogout()}
            >
              <LogOut size={18} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          )}
          <span className="admin-security-note">
            <span aria-hidden="true">✓</span>
            <span>Espacio institucional seguro</span>
          </span>
        </div>
      </aside>

      <div className="admin-workspace-content">
        <header className="admin-topbar">
          <button
            className="admin-mobile-toggle"
            type="button"
            aria-label="Abrir menú de administración"
            onClick={() => setIsMobileOpen(true)}
          >
            <Menu size={21} aria-hidden="true" />
          </button>
          <div className="admin-topbar-title">
            <strong>Panel administrativo</strong>
            <span>{roleLabel}</span>
          </div>
          <div className="admin-topbar-actions">
            <button
              className="admin-icon-button"
              type="button"
              aria-label="Ir al panel de indicadores"
              title="Panel de indicadores"
              onClick={() => onNavigate('/admin/dashboard')}
            >
              <LayoutDashboard size={19} aria-hidden="true" />
            </button>
            <NotificationBell
              buttonClassName="admin-icon-button"
              onNavigate={navigate}
            />
            <button
              className="admin-topbar-user"
              type="button"
              aria-label="Ir a mi perfil"
              title="Mi perfil"
              onClick={() => navigate('/admin/profile')}
            >
              <span className="avatar avatar-sm" aria-hidden="true">
                {initials(userName)}
              </span>
              <span className="admin-topbar-user-copy">
                <strong>{userName ?? 'Administración'}</strong>
                <small>{roleLabel}</small>
              </span>
            </button>
          </div>
        </header>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  )
}
