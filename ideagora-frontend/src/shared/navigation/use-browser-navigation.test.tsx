import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useBrowserNavigation } from './use-browser-navigation'

afterEach(() => {
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
})

describe('useBrowserNavigation', () => {
  it('pushes internal routes and follows browser history changes', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
    window.history.replaceState({}, '', '/explorar')
    const { result } = renderHook(() => useBrowserNavigation())
    const previousLength = window.history.length

    act(() => result.current.navigate('/iniciar-sesion'))

    expect(window.location.pathname).toBe('/iniciar-sesion')
    expect(result.current.currentPath).toBe('/iniciar-sesion')
    expect(window.history.length).toBe(previousLength + 1)

    window.history.replaceState({}, '', '/registro')
    act(() => window.dispatchEvent(new PopStateEvent('popstate')))

    expect(result.current.currentPath).toBe('/registro')
  })
})
