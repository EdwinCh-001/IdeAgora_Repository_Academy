import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  ProfileAvatarStoragePort,
  UploadedAvatarFile,
} from '../application/ports/profile-avatar-storage.port.js';

const MIME_TYPES = {
  jpg: 'image/jpeg',
  png: 'image/png',
} as const;

const FILENAME_PATTERN =
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(?:jpg|png)$/i;

@Injectable()
export class ProfileAvatarStorage implements ProfileAvatarStoragePort {
  private readonly directory: string;

  constructor(config: ConfigService) {
    this.directory = resolve(
      config.get<string>('PROFILE_UPLOADS_DIR') ??
        join(process.cwd(), 'uploads', 'profile-avatars'),
    );
  }

  async save(file: UploadedAvatarFile | undefined): Promise<{ url: string }> {
    if (!file || file.size === 0) {
      throw new BadRequestException('Selecciona una fotografía de perfil.');
    }
    if (
      file.size > 5 * 1024 * 1024 ||
      file.buffer.byteLength > 5 * 1024 * 1024
    ) {
      throw new BadRequestException(
        'La fotografía de perfil no puede superar 5 MB.',
      );
    }

    const extension = this.getValidatedExtension(file);
    const filename = `${randomUUID()}.${extension}`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, filename), file.buffer, {
      flag: 'wx',
      mode: 0o644,
    });

    return { url: `/public/profile-avatars/${filename}` };
  }

  async removeByUrl(url: string | null | undefined): Promise<void> {
    const filename = this.filenameFromUrl(url);
    if (!filename) {
      return;
    }
    try {
      await unlink(join(this.directory, filename));
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        return;
      }
      throw error;
    }
  }

  async read(filename: string): Promise<{
    content: Buffer;
    contentType: string;
  }> {
    if (!FILENAME_PATTERN.test(filename)) {
      throw new NotFoundException('Fotografía no encontrada.');
    }

    try {
      return {
        content: await readFile(join(this.directory, filename)),
        contentType:
          MIME_TYPES[
            extname(filename).slice(1).toLowerCase() as keyof typeof MIME_TYPES
          ],
      };
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        throw new NotFoundException('Fotografía no encontrada.');
      }
      throw error;
    }
  }

  private filenameFromUrl(url: string | null | undefined): string | null {
    if (!url) return null;
    const prefix = '/public/profile-avatars/';
    if (!url.startsWith(prefix)) return null;
    const filename = url.slice(prefix.length);
    return FILENAME_PATTERN.test(filename) ? filename : null;
  }

  private getValidatedExtension(
    file: UploadedAvatarFile,
  ): keyof typeof MIME_TYPES {
    const isJpeg =
      file.mimetype === MIME_TYPES.jpg &&
      file.buffer.length >= 3 &&
      file.buffer[0] === 0xff &&
      file.buffer[1] === 0xd8 &&
      file.buffer[2] === 0xff;
    const isPng =
      file.mimetype === MIME_TYPES.png &&
      file.buffer.length >= 8 &&
      file.buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      );

    if (isJpeg) return 'jpg';
    if (isPng) return 'png';
    throw new BadRequestException(
      'La foto debe ser una imagen JPG o PNG válida.',
    );
  }
}
