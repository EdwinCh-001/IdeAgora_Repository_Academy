import {
  Controller,
  Get,
  Header,
  Inject,
  Param,
  StreamableFile,
} from '@nestjs/common';
import {
  PROFILE_AVATAR_STORAGE,
  type ProfileAvatarStoragePort,
} from '../application/ports/profile-avatar-storage.port.js';

@Controller('public/profile-avatars')
export class ProfileAvatarsController {
  constructor(
    @Inject(PROFILE_AVATAR_STORAGE)
    private readonly storage: ProfileAvatarStoragePort,
  ) {}

  @Get(':filename')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async getAvatar(
    @Param('filename') filename: string,
  ): Promise<StreamableFile> {
    const avatar = await this.storage.read(filename);
    return new StreamableFile(avatar.content, { type: avatar.contentType });
  }
}
