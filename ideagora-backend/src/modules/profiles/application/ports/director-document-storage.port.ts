export interface UploadedPdfFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface SavedDirectorDocument {
  storagePath: string;
  fileName: string;
  sizeBytes: number;
}

export interface DirectorDocumentStoragePort {
  save(file: UploadedPdfFile | undefined): Promise<SavedDirectorDocument>;
  read(storagePath: string): Promise<Buffer>;
  remove(storagePath: string): Promise<void>;
}

export const DIRECTOR_DOCUMENT_STORAGE = Symbol('DIRECTOR_DOCUMENT_STORAGE');
