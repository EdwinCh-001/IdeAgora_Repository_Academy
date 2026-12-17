export interface InterestOption {
  id: string
  name: string
}

export interface MyProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  jobTitle: string | null
  avatarUrl: string | null
  role: string
  status: string
  universityId: string | null
  universityName: string | null
  campusId: string | null
  campusName: string | null
  facultyId: string | null
  facultyName: string | null
  careerId: string | null
  careerName: string | null
  interests: InterestOption[]
  createdAt: string
}

export interface UpdateProfilePayload {
  firstName?: string
  lastName?: string
  phone?: string
  jobTitle?: string
  interestIds?: string[]
  avatar?: File | null
}
