import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ProjectFileStorage } from './project-file.storage.js';

const PDF = Buffer.from('%PDF-1.7\narchivo de prueba');
const PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00,
]);
const DOCX = Buffer.concat([
  Buffer.from([0x50, 0x4b, 0x03, 0x04]),
  Buffer.from('[Content_Types].xml word/document.xml'),
]);

function createStorage(directory: string): ProjectFileStorage {
  const config = {
    get: vi.fn().mockReturnValue(directory),
  } as unknown as ConfigService;
  return new ProjectFileStorage(config);
}

describe('ProjectFileStorage', () => {
  it('stores allowed real file types and replaces a misleading extension', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ideagora-project-files-'));
    const storage = createStorage(directory);

    try {
      const pdf = await storage.save({
        originalname: 'informe ejecutable.docx',
        mimetype: 'application/octet-stream',
        size: PDF.length,
        buffer: PDF,
      });
      expect(pdf.mimeType).toBe('application/pdf');
      expect(pdf.extension).toBe('pdf');
      expect(pdf.fileName).toBe('informe ejecutable.pdf');
      expect(await readFile(join(directory, pdf.storagePath))).toEqual(PDF);

      const png = await storage.save({
        originalname: 'diagrama',
        mimetype: 'image/png',
        size: PNG.length,
        buffer: PNG,
      });
      expect(png).toMatchObject({
        mimeType: 'image/png',
        extension: 'png',
        fileName: 'diagrama.png',
      });

      const docx = await storage.save({
        originalname: 'documento final.docx',
        mimetype:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: DOCX.length,
        buffer: DOCX,
      });
      expect(docx.extension).toBe('docx');
      expect(docx.fileName).toBe('documento final.docx');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('rejects files whose real content is not allowed', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'ideagora-project-files-'));
    const storage = createStorage(directory);

    try {
      await expect(
        storage.save({
          originalname: 'virus.pdf',
          mimetype: 'application/pdf',
          size: 4,
          buffer: Buffer.from('MZ!!'),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        storage.save({
          originalname: 'falso.docx',
          mimetype:
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          size: 4,
          buffer: Buffer.from([0x50, 0x4b, 0x03, 0x04]),
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});
