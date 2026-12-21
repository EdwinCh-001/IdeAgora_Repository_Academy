import {
  Body,
  Controller,
  Get,
  Patch,
  Req,
  UnauthorizedException,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { GetMyProfileUseCase } from '../application/get-my-profile.use-case.js';
import { ListInterestOptionsUseCase } from '../application/list-interest-options.use-case.js';
import { UpdateMyProfileUseCase } from '../application/update-my-profile.use-case.js';
import type { ProfileActor } from '../domain/user-profile-repository.js';
import type { UploadedAvatarFile } from '../application/ports/profile-avatar-storage.port.js';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto.js';

@Controller('users/me')
@UseGuards(JwtAuthGuard)
export class UserProfileController {
  constructor(
    private readonly getMyProfile: GetMyProfileUseCase,
    private readonly listInterestOptions: ListInterestOptionsUseCase,
    private readonly updateMyProfile: UpdateMyProfileUseCase,
  ) {}

  @Get()
  get(@Req() request: AuthenticatedRequest) {
    return this.getMyProfile.execute(this.getActor(request).id);
  }

  @Get('interests')
  interests() {
    return this.listInterestOptions.execute();
  }

  @Patch()
  @UseInterceptors(
    FileInterceptor('avatar', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    }),
  )
  update(
    @Body() body: UpdateMyProfileDto,
    @UploadedFile() avatar: UploadedAvatarFile | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.updateMyProfile.execute(
      this.getActor(request),
      {
        firstName: body.firstName,
        lastName: body.lastName,
        phone: body.phone,
        jobTitle: body.jobTitle,
        interestIds: body.interestIds,
      },
      avatar,
    );
  }

  private getActor(request: AuthenticatedRequest): ProfileActor {
    if (!request.user) {
      throw new UnauthorizedException('Inicia sesión para continuar.');
    }
    return {
      id: request.user.id,
      firstName: request.user.firstName,
      lastName: request.user.lastName,
      ipAddress: request.ip ?? null,
    };
  }
}
