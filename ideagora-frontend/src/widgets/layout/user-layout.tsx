import type { ReactNode } from 'react'
import type { AuthenticatedUser } from '../../entities/user'
import { PublicNavbar } from './public-navbar'

interface UserLayoutProps {
  children: ReactNode
  currentPath: string
  user: AuthenticatedUser
  onNavigate: (path: string) => void
  onLogout: () => Promise<void>
  className?: string
}

export function UserLayout({
  children,
  currentPath,
  user,
  onNavigate,
  onLogout,
  className = '',
}: UserLayoutProps) {
  return (
    <div className={`user-layout${className ? ` ${className}` : ''}`}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <PublicNavbar
        currentPath={currentPath}
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main className="user-main" id="contenido">
        {children}
      </main>
      <footer className="user-footer">
        <div className="page-container">
          <span>IdeAgora · Comunidad académica interuniversitaria</span>
          <span>Ideas que conectan. Conocimiento que transforma.</span>
        </div>
      </footer>
    </div>
  )
}
