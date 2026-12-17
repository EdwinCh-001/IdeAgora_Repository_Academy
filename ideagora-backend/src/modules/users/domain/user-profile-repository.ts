export interface InterestOption {
  id: string;
  name: string;
}

export interface MyProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  jobTitle: string | null;
  avatarUrl: string | null;
  role: string;
  status: string;
  universityId: string | null;
  universityName: string | null;
  campusId: string | null;
  campusName: string | null;
  facultyId: string | null;
  facultyName: string | null;
  careerId: string | null;
  careerName: string | null;
  interests: InterestOption[];
  createdAt: Date;
}

export interface ProfileActor {
  id: string;
  firstName: string;
  lastName: string;
  ipAddress: string | null;
}

export interface UpdateMyProfileInput {
  userId: string;
  actor: ProfileActor;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  jobTitle?: string | null;
  interestIds?: string[];
  avatarUrl?: string;
  now: Date;
}

export interface UserProfileRepository {
  getProfile(userId: string): Promise<MyProfile | null>;
  listInterests(): Promise<InterestOption[]>;
  findExistingInterestIds(ids: string[]): Promise<string[]>;
  updateProfile(input: UpdateMyProfileInput): Promise<MyProfile | null>;
}

export const USER_PROFILE_REPOSITORY = Symbol('USER_PROFILE_REPOSITORY');
