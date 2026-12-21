import type { SavedProjectFile } from '../../domain/project-repository.js';

export const MAX_PROJECT_FILE_SIZE = 10 * 1024 * 1024;

export interface UploadedProjectFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface ProjectFileStoragePort {
  save(file: UploadedProjectFile | undefined): Promise<SavedProjectFile>;
  read(storagePath: string): Promise<Buffer>;
  remove(storagePath: string): Promise<void>;
}

export const PROJECT_FILE_STORAGE = Symbol('PROJECT_FILE_STORAGE');
