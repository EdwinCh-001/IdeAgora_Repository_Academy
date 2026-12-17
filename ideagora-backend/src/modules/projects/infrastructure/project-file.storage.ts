import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SavedProjectFile } from '../domain/project-repository.js';

export const MAX_PROJECT_FILE_SIZE = 10 * 1024 * 1024;

export const PROJECT_FILE_INTERCEPTOR_LIMITS = {
  fileSize: MAX_PROJECT_FILE_SIZE,
  files: 1,
};

export interface UploadedProjectFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

interface DetectedFileType {
  mimeType: string;
  extension: string;
}

const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const EMPTY_ZIP_SIGNATURE = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

@Injectable()
export class ProjectFileStorage {
  private readonly directory: string;

  constructor(config: ConfigService) {
    this.directory = resolve(
      config.get<string>('PROJECT_FILES_DIR') ??
        join(process.cwd(), 'uploads', 'project-files'),
    );
  }

  async save(
    file: UploadedProjectFile | undefined,
  ): Promise<SavedProjectFile> {
    if (!file || file.size === 0 || file.buffer.byteLength === 0) {
      throw new BadRequestException('Selecciona un archivo del proyecto.');
    }
    if (file.size !== file.buffer.byteLength) {
      throw new BadRequestException('El archivo recibido está incompleto.');
    }
    if (file.size > MAX_PROJECT_FILE_SIZE) {
      throw new BadRequestException(
        'Cada archivo del proyecto puede pesar hasta 10 MB.',
      );
    }

    const detected = this.detectFileType(file);
    if (!detected) {
      throw new BadRequestException(
        'El archivo debe ser PDF, DOCX, ZIP, JPG o PNG válido.',
      );
    }

    const storagePath = `${randomUUID()}.${detected.extension}`;
    await mkdir(this.directory, { recursive: true });
    await writeFile(join(this.directory, storagePath), file.buffer, {
      flag: 'wx',
      mode: 0o600,
    });

    return {
      storagePath,
      fileName: this.sanitizeFileName(file.originalname, detected.extension),
      mimeType: detected.mimeType,
      extension: detected.extension,
      sizeBytes: file.buffer.byteLength,
    };
  }

  async read(storagePath: string): Promise<Buffer> {
    this.assertStoragePath(storagePath);
    try {
      return await readFile(join(this.directory, storagePath));
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        throw new NotFoundException('Archivo del proyecto no encontrado.');
      }
      throw error;
    }
  }

  async remove(storagePath: string): Promise<void> {
    this.assertStoragePath(storagePath);
    await rm(join(this.directory, storagePath), { force: true });
  }

  private detectFileType(file: UploadedProjectFile): DetectedFileType | null {
    const buffer = file.buffer;
    const originalName = file.originalname.toLowerCase();
    const declaredType = file.mimetype.toLowerCase();

    if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { mimeType: 'application/pdf', extension: 'pdf' };
    }
    if (buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
      return { mimeType: 'image/png', extension: 'png' };
    }
    if (
      buffer.byteLength >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    ) {
      return { mimeType: 'image/jpeg', extension: 'jpg' };
    }

    const zipStart = buffer.subarray(0, 4);
    const isZip =
      zipStart.equals(ZIP_SIGNATURE) || zipStart.equals(EMPTY_ZIP_SIGNATURE);
    if (isZip) {
      const wantsDocx =
        originalName.endsWith('.docx') ||
        declaredType ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      if (wantsDocx) {
        const content = buffer.toString('latin1');
        if (
          content.includes('[Content_Types].xml') &&
          content.includes('word/')
        ) {
          return {
            mimeType:
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            extension: 'docx',
          };
        }
        return null;
      }

      if (
        originalName.endsWith('.zip') ||
        declaredType === 'application/zip' ||
        declaredType === 'application/x-zip-compressed'
      ) {
        return { mimeType: 'application/zip', extension: 'zip' };
      }
    }

    return null;
  }

  private sanitizeFileName(
    originalName: string,
    extension: string,
  ): string {
    const baseName = originalName
      .replace(/\\/g, '/')
      .split('/')
      .pop()
      ?.replace(/[^a-zA-Z0-9._ -]/g, '_')
      .trim()
      .slice(0, 240);
    if (!baseName) {
      return `archivo.${extension}`;
    }

    const lowerName = baseName.toLowerCase();
    const hasCanonicalExtension =
      extension === 'jpg'
        ? lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')
        : lowerName.endsWith(`.${extension}`);
    if (hasCanonicalExtension) {
      return baseName;
    }

    const withoutExtension = baseName.replace(/\.[^.]+$/, '').trim();
    return `${withoutExtension || 'archivo'}.${extension}`;
  }

  private assertStoragePath(storagePath: string): void {
    if (
      !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(?:pdf|docx|zip|jpg|png)$/i.test(
        storagePath,
      )
    ) {
      throw new NotFoundException('Archivo del proyecto no encontrado.');
    }
  }
}
