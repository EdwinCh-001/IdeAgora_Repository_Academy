import type { ReactNode } from 'react'
import type { AuthenticatedUser } from '../../features/auth/types/auth-types'
import { PublicFooter } from './public-footer'
import { PublicNavbar } from './public-navbar'
import { TopographicBackground } from './topographic-background'

interface PublicLayoutProps {
  children: ReactNode
  currentPath: string
  onNavigate: (path: string) => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
  showFooter?: boolean
  className?: string
}

export function PublicLayout({
  children,
  currentPath,
  onNavigate,
  user,
  onLogout,
  showFooter = true,
  className = '',
}: PublicLayoutProps) {
  return (
    <div className={`public-layout${className ? ` ${className}` : ''}`}>
      <TopographicBackground />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <PublicNavbar
        currentPath={currentPath}
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
      <main className="public-main" id="contenido">
        {children}
      </main>
      {showFooter && <PublicFooter onNavigate={onNavigate} />}
    </div>
  )
}
