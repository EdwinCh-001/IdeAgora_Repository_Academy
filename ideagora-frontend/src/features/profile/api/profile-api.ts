import { apiClient } from '../../../shared/api/api-client'
import type {
  InterestOption,
  MyProfile,
  UpdateProfilePayload,
} from '../types/profile-types'

export const profileApi = {
  async get(): Promise<MyProfile> {
    const response = await apiClient.get<MyProfile>('/users/me')
    return response.data
  },

  async listInterests(): Promise<InterestOption[]> {
    const response = await apiClient.get<InterestOption[]>('/users/me/interests')
    return response.data
  },

  async update(payload: UpdateProfilePayload): Promise<MyProfile> {
    const data = new FormData()
    if (payload.firstName !== undefined) {
      data.append('firstName', payload.firstName)
    }
    if (payload.lastName !== undefined) {
      data.append('lastName', payload.lastName)
    }
    if (payload.phone !== undefined) {
      data.append('phone', payload.phone)
    }
    if (payload.jobTitle !== undefined) {
      data.append('jobTitle', payload.jobTitle)
    }
    if (payload.interestIds !== undefined) {
      data.append('interestIds', JSON.stringify(payload.interestIds))
    }
    if (payload.avatar) {
      data.append('avatar', payload.avatar)
    }

    const response = await apiClient.patch<MyProfile>('/users/me', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}
