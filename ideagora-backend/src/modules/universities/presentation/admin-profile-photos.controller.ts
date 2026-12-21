import {
  Controller,
  Get,
  Header,
  Inject,
  Param,
  StreamableFile,
} from '@nestjs/common';
import {
  ADMIN_PROFILE_PHOTO_STORAGE,
  type AdminProfilePhotoStoragePort,
} from '../application/ports/admin-profile-photo-storage.port.js';

@Controller('public/admin-profile-photos')
export class AdminProfilePhotosController {
  constructor(
    @Inject(ADMIN_PROFILE_PHOTO_STORAGE)
    private readonly photoStorage: AdminProfilePhotoStoragePort,
  ) {}

  @Get(':filename')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  async getPhoto(
    @Param('filename') filename: string,
  ): Promise<StreamableFile> {
    const photo = await this.photoStorage.read(filename);
    return new StreamableFile(photo.content, { type: photo.contentType });
  }
}
