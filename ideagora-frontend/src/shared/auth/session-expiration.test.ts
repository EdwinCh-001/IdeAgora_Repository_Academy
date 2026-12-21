import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  notifySessionExpired,
  subscribeToSessionExpiration,
} from './session-expiration'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('session expiration notifications', () => {
  it('notifies active listeners and stops after unsubscribe', () => {
    const listener = vi.fn()
    const unsubscribe = subscribeToSessionExpiration(listener)

    notifySessionExpired()
    unsubscribe()
    notifySessionExpired()

    expect(listener).toHaveBeenCalledTimes(1)
  })
})
