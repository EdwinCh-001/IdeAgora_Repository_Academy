export type UserRole = 'ADMIN_GLOBAL' | 'ADMIN_LOCAL' | 'STUDENT' | 'DIRECTOR'
export type AdminWorkspaceRole = Extract<
  UserRole,
  'ADMIN_GLOBAL' | 'ADMIN_LOCAL'
>

export interface AuthenticatedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: UserRole
}

export interface AuthSession {
  accessToken: string
  user: AuthenticatedUser
}
