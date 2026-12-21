export interface UploadedAvatarFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface ProfileAvatarStoragePort {
  save(file: UploadedAvatarFile | undefined): Promise<{ url: string }>;
  removeByUrl(url: string | null | undefined): Promise<void>;
  read(filename: string): Promise<{ content: Buffer; contentType: string }>;
}

export const PROFILE_AVATAR_STORAGE = Symbol('PROFILE_AVATAR_STORAGE');
