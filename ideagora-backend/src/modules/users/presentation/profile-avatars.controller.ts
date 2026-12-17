import {
  Controller,
  Get,
  Header,
  Param,
  StreamableFile,
} from '@nestjs/common';
import { ProfileAvatarStorage } from '../infrastructure/profile-avatar.storage.js';

@Controller('public/profile-avatars')
export class ProfileAvatarsController {
  constructor(private readonly storage: ProfileAvatarStorage) {}

  @Get(':filename')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async getAvatar(
    @Param('filename') filename: string,
  ): Promise<StreamableFile> {
    const avatar = await this.storage.read(filename);
    return new StreamableFile(avatar.content, { type: avatar.contentType });
  }
}
