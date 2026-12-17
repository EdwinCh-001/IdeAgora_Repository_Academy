import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  InterestOption,
  MyProfile,
  UpdateMyProfileInput,
  UserProfileRepository,
} from '../domain/user-profile-repository.js';

const profileSelect = {
  id: true,
  email: true,
  first_name: true,
  last_name: true,
  phone: true,
  job_title: true,
  avatar_url: true,
  role: true,
  status: true,
  university_id: true,
  campus_id: true,
  faculty_id: true,
  career_id: true,
  created_at: true,
  universities: { select: { name: true } },
  campuses: { select: { name: true } },
  faculties: { select: { name: true } },
  careers: { select: { name: true } },
  user_interests: {
    select: {
      interest_catalog: { select: { id: true, name: true } },
    },
  },
} satisfies Prisma.usersSelect;

type ProfileRow = Prisma.usersGetPayload<{ select: typeof profileSelect }>;

@Injectable()
export class PrismaUserProfileRepository implements UserProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(userId: string): Promise<MyProfile | null> {
    const user = await this.prisma.users.findUnique({
      where: { id: userId },
      select: profileSelect,
    });
    return user ? this.map(user) : null;
  }

  async listInterests(): Promise<InterestOption[]> {
    return this.prisma.interest_catalog.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async findExistingInterestIds(ids: string[]): Promise<string[]> {
    if (ids.length === 0) {
      return [];
    }
    const interests = await this.prisma.interest_catalog.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    return interests.map(({ id }) => id);
  }

  async updateProfile(input: UpdateMyProfileInput): Promise<MyProfile | null> {
    return this.prisma.$transaction(async (transaction) => {
      const data: Prisma.usersUpdateInput = { updated_at: input.now };
      const changedFields: string[] = [];

      if (input.firstName !== undefined) {
        data.first_name = input.firstName;
        changedFields.push('first_name');
      }
      if (input.lastName !== undefined) {
        data.last_name = input.lastName;
        changedFields.push('last_name');
      }
      if (input.phone !== undefined) {
        data.phone = input.phone;
        changedFields.push('phone');
      }
      if (input.jobTitle !== undefined) {
        data.job_title = input.jobTitle;
        changedFields.push('job_title');
      }
      if (input.avatarUrl !== undefined) {
        data.avatar_url = input.avatarUrl;
        changedFields.push('avatar_url');
      }
      if (input.interestIds !== undefined) {
        changedFields.push('interests');
      }

      if (changedFields.length > 0) {
        await transaction.users.update({
          where: { id: input.userId },
          data,
          select: { id: true },
        });
      }

      if (input.interestIds !== undefined) {
        await transaction.user_interests.deleteMany({
          where: { user_id: input.userId },
        });
        if (input.interestIds.length > 0) {
          await transaction.user_interests.createMany({
            data: input.interestIds.map((interestId) => ({
              user_id: input.userId,
              interest_id: interestId,
            })),
          });
        }
      }

      if (changedFields.length > 0) {
        await transaction.audit_logs.create({
          data: {
            actor_id: input.actor.id,
            actor_name:
              `${input.actor.firstName} ${input.actor.lastName}`.slice(0, 200),
            action: 'USER_PROFILE_UPDATED',
            entity_type: 'USER',
            entity_id: input.userId,
            metadata: { changed_fields: changedFields },
            ip_address: input.actor.ipAddress ?? undefined,
          },
        });
      }

      const updated = await transaction.users.findUnique({
        where: { id: input.userId },
        select: profileSelect,
      });
      return updated ? this.map(updated) : null;
    });
  }

  private map(row: ProfileRow): MyProfile {
    return {
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      phone: row.phone,
      jobTitle: row.job_title,
      avatarUrl: row.avatar_url,
      role: row.role,
      status: row.status,
      universityId: row.university_id,
      universityName: row.universities?.name ?? null,
      campusId: row.campus_id,
      campusName: row.campuses?.name ?? null,
      facultyId: row.faculty_id,
      facultyName: row.faculties?.name ?? null,
      careerId: row.career_id,
      careerName: row.careers?.name ?? null,
      interests: row.user_interests
        .map(({ interest_catalog }) => interest_catalog)
        .sort((a, b) => a.name.localeCompare(b.name, 'es')),
      createdAt: row.created_at,
    };
  }
}
