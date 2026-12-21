import axios, { type AxiosAdapter } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, setAccessToken } from './api-client'
import { subscribeToSessionExpiration } from '../auth/session-expiration'

const originalAdapter = apiClient.defaults.adapter
let unsubscribe: () => void = () => undefined

afterEach(() => {
  unsubscribe()
  unsubscribe = () => undefined
  apiClient.defaults.adapter = originalAdapter
  setAccessToken(null)
  vi.restoreAllMocks()
})

describe('apiClient session refresh', () => {
  it('expires the UI session once when concurrent refresh attempts fail', async () => {
    const listener = vi.fn()
    unsubscribe = subscribeToSessionExpiration(listener)
    setAccessToken('expired-access-token')

    const unauthorizedAdapter: AxiosAdapter = (config) =>
      Promise.reject(
        new axios.AxiosError(
          'Unauthorized',
          axios.AxiosError.ERR_BAD_REQUEST,
          config,
          undefined,
          {
            data: { message: 'Unauthorized' },
            status: 401,
            statusText: 'Unauthorized',
            headers: {},
            config,
          },
        ),
      )
    apiClient.defaults.adapter = unauthorizedAdapter

    await Promise.allSettled([
      apiClient.get('/private/profile'),
      apiClient.get('/private/projects'),
    ])

    expect(listener).toHaveBeenCalledTimes(1)
  })
})
