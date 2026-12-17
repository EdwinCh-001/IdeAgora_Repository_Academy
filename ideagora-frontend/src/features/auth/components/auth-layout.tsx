import type { ReactNode } from 'react'
import type { AuthenticatedUser } from '../types/auth-types'
import { PublicNavbar } from '../../../shared/ui/public-navbar'
import { TopographicBackground } from '../../../shared/ui/topographic-background'
import { AuthBrandPanel } from './auth-brand-panel'

interface AuthLayoutProps {
  children: ReactNode
  eyebrow: string
  title: string
  description: string
  footer?: string
  currentPath: string
  onNavigate: (path: string) => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
}

export function AuthLayout({
  children,
  eyebrow,
  title,
  description,
  footer,
  currentPath,
  onNavigate,
  user,
  onLogout,
}: AuthLayoutProps) {
  return (
    <div className="auth-layout">
      <TopographicBackground />
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <PublicNavbar
        currentPath={currentPath}
        user={user}
        onNavigate={onNavigate}
        onLogout={onLogout}
        variant="auth"
      />
      <main className="auth-shell" id="contenido">
        <AuthBrandPanel
          eyebrow={eyebrow}
          title={title}
          description={description}
          footer={footer}
        />
        {children}
      </main>
    </div>
  )
}
