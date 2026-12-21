import type { AuthenticatedUser } from '../../entities/user'
import { normalizePath } from '../../shared/navigation/normalize-path'

export function isExplorePath(path: string): boolean {
  return path === '/explorar' || path === '/projects'
}

export function publicProjectId(path: string): string | null {
  const match = path.match(/^\/(?:proyectos|projects)\/([^/]+)$/)
  return match?.[1] ?? null
}

export function privateProjectId(path: string): string | null {
  const match = path.match(/^\/mis-proyectos\/([^/]+)$/)
  return match?.[1] ?? null
}

export function isLoginPath(path: string): boolean {
  return path === '/login' || path === '/iniciar-sesion'
}

export function isRegisterPath(path: string): boolean {
  return path === '/register' || path === '/registro'
}

export function isDirectorProfilePath(path: string): boolean {
  return path === '/director/profile' || path === '/perfil/hoja-de-vida'
}

function adminHomeFor(role: AuthenticatedUser['role']): string {
  return role === 'ADMIN_GLOBAL' ? '/admin/global' : '/admin/university'
}

export function routeForRole(role: AuthenticatedUser['role']): string {
  if (role === 'ADMIN_GLOBAL' || role === 'ADMIN_LOCAL') {
    return adminHomeFor(role)
  }
  return '/explorar'
}

export function resolvePathForUser(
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
    if (user.role === 'DIRECTOR') return '/director/profile'
    return isAdmin ? '/admin/profile' : '/perfil'
  }

  if (normalized === '/perfil') {
    return isAdmin ? '/admin/profile' : '/perfil'
  }

  if (privateProjectId(normalized)) {
    return user.role === 'STUDENT' || user.role === 'DIRECTOR'
      ? normalized
      : '/home'
  }

  if (publicProjectId(normalized)) return normalized

  if (isAdmin) {
    if (normalized.startsWith('/admin')) {
      if (normalized === '/admin/profile') return normalized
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
