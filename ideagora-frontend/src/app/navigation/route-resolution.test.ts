import { describe, expect, it } from 'vitest'
import {
  privateProjectId,
  publicProjectId,
  resolvePathForUser,
  routeForRole,
} from './route-resolution'
import type { AuthenticatedUser } from '../../entities/user'

const student: AuthenticatedUser = {
  id: 'student-id',
  email: 'student@example.edu',
  firstName: 'Ada',
  lastName: 'Lovelace',
  role: 'STUDENT',
}

describe('route resolution', () => {
  it('keeps students on their director application and redirects directors to their profile', () => {
    expect(resolvePathForUser(student, '/perfil/ascender-director')).toBe(
      '/perfil/ascender-director',
    )
    expect(
      resolvePathForUser({ ...student, role: 'DIRECTOR' }, '/perfil/ascender-director'),
    ).toBe('/director/profile')
  })

  it('protects private project routes from administrator roles', () => {
    expect(
      resolvePathForUser({ ...student, role: 'ADMIN_LOCAL' }, '/mis-proyectos/project-id'),
    ).toBe('/home')
    expect(privateProjectId('/mis-proyectos/project-id')).toBe('project-id')
  })

  it('preserves public project paths and routes administrators to their workspace', () => {
    expect(publicProjectId('/proyectos/project-id')).toBe('project-id')
    expect(routeForRole('ADMIN_GLOBAL')).toBe('/admin/global')
    expect(routeForRole('ADMIN_LOCAL')).toBe('/admin/university')
  })

  it('routes administrator profiles to the administrative workspace', () => {
    expect(
      resolvePathForUser({ ...student, role: 'ADMIN_GLOBAL' }, '/perfil'),
    ).toBe('/admin/profile')
    expect(
      resolvePathForUser({ ...student, role: 'ADMIN_LOCAL' }, '/admin/profile'),
    ).toBe('/admin/profile')
    expect(
      resolvePathForUser(
        { ...student, role: 'ADMIN_GLOBAL' },
        '/perfil/ascender-director',
      ),
    ).toBe('/admin/profile')
    expect(resolvePathForUser(student, '/perfil')).toBe('/perfil')
  })
})
