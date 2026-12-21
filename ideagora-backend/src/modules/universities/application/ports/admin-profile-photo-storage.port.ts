export interface UploadedImageFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface AdminProfilePhotoStoragePort {
  save(file: UploadedImageFile | undefined): Promise<{ url: string }>;
  read(filename: string): Promise<{ content: Buffer; contentType: string }>;
}

export const ADMIN_PROFILE_PHOTO_STORAGE = Symbol(
  'ADMIN_PROFILE_PHOTO_STORAGE',
);
