export type {
  AuthenticatedUser,
  AuthSession,
  UserRole,
} from '../../../entities/user'

export interface RegistrationOptions {
  university: {
    id: string
    name: string
  }
  campusId: string | null
  faculties: Array<{
    id: string
    name: string
    careers: Array<{
      id: string
      name: string
    }>
  }>
  interests: Array<{
    id: string
    name: string
  }>
}

export interface RegisterUserPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  facultyId: string
  careerId: string
  interestIds: string[]
}
