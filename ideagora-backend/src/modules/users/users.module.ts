import { Module } from '@nestjs/common';
import { AuthenticationModule } from '../authentication/authentication.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { GetMyProfileUseCase } from './application/get-my-profile.use-case.js';
import { ListInterestOptionsUseCase } from './application/list-interest-options.use-case.js';
import { UpdateMyProfileUseCase } from './application/update-my-profile.use-case.js';
import { USER_PROFILE_REPOSITORY } from './domain/user-profile-repository.js';
import { PROFILE_AVATAR_STORAGE } from './application/ports/profile-avatar-storage.port.js';
import { PrismaUserProfileRepository } from './infrastructure/prisma-user-profile.repository.js';
import { ProfileAvatarStorage } from './infrastructure/profile-avatar.storage.js';
import { ProfileAvatarsController } from './presentation/profile-avatars.controller.js';
import { UserProfileController } from './presentation/user-profile.controller.js';

@Module({
  imports: [AuthenticationModule, PrismaModule],
  controllers: [UserProfileController, ProfileAvatarsController],
  providers: [
    GetMyProfileUseCase,
    ListInterestOptionsUseCase,
    UpdateMyProfileUseCase,
    ProfileAvatarStorage,
    {
      provide: PROFILE_AVATAR_STORAGE,
      useExisting: ProfileAvatarStorage,
    },
    JwtAuthGuard,
    {
      provide: USER_PROFILE_REPOSITORY,
      useClass: PrismaUserProfileRepository,
    },
  ],
})
export class UsersModule {}
