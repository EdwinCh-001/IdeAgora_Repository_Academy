import { Injectable } from '@nestjs/common';
import { project_status } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type {
  ProjectFileRepository as ProjectFilePort,
  ProjectActor,
  ProjectFileRecord,
  ProjectResult,
  SavedProjectFile,
  StoredProjectFile,
} from '../domain/project-repository.js';
import { PROJECT_FILE_LIMIT } from '../domain/project-repository.js';
import {
  PrismaProjectRepositorySupport,
  fileSelect,
} from './prisma-project.repository.shared.js';

@Injectable()
export class PrismaProjectFileRepository
  extends PrismaProjectRepositorySupport
  implements ProjectFilePort
{
  constructor(prisma: PrismaService) {
    super(prisma);
  }

  async createFile(input: {
    actor: ProjectActor;
    projectId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findEditableAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (access.ok === false) {
        return this.failure(access.reason);
      }
      const fileCount = await transaction.project_files.count({
        where: { project_id: input.projectId, is_current: true },
      });
      if (fileCount >= PROJECT_FILE_LIMIT) {
        return this.failure('FILE_LIMIT');
      }
      const file = await transaction.project_files.create({
        data: {
          project_id: input.projectId,
          uploaded_by: input.actor.id,
          file_name: input.file.fileName,
          description: input.description,
          storage_path: input.file.storagePath,
          mime_type: input.file.mimeType,
          extension: input.file.extension,
          size_bytes: input.file.sizeBytes,
          version: 1,
          is_current: true,
          created_at: input.now,
        },
        select: fileSelect,
      });
      await this.touchProject(transaction, input.projectId, input.now);
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FILE_UPLOADED',
        projectId: input.projectId,
        metadata: {
          file_id: file.id,
          file_name: file.file_name,
          version: file.version,
        },
      });
      return { ok: true, value: this.mapFile(file) };
    });
  }

  async createFileVersion(input: {
    actor: ProjectActor;
    projectId: string;
    fileId: string;
    file: SavedProjectFile;
    description: string | null;
    now: Date;
  }): Promise<ProjectResult<ProjectFileRecord>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findEditableAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (access.ok === false) {
        return this.failure(access.reason);
      }
      const current = await transaction.project_files.findFirst({
        where: { id: input.fileId, project_id: input.projectId },
        select: {
          id: true,
          file_group_id: true,
          version: true,
          is_current: true,
          file_name: true,
        },
      });
      if (!current) {
        return this.failure('NOT_FOUND');
      }
      if (!current.is_current) {
        return this.failure('FILE_VERSION_CONFLICT');
      }
      const replaced = await transaction.project_files.updateMany({
        where: { id: current.id, is_current: true },
        data: { is_current: false },
      });
      if (replaced.count !== 1) {
        return this.failure('FILE_VERSION_CONFLICT');
      }
      const file = await transaction.project_files.create({
        data: {
          project_id: input.projectId,
          file_group_id: current.file_group_id,
          uploaded_by: input.actor.id,
          file_name: input.file.fileName,
          description: input.description ?? null,
          storage_path: input.file.storagePath,
          mime_type: input.file.mimeType,
          extension: input.file.extension,
          size_bytes: input.file.sizeBytes,
          version: current.version + 1,
          is_current: true,
          created_at: input.now,
        },
        select: fileSelect,
      });
      await this.touchProject(transaction, input.projectId, input.now);
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FILE_VERSION_CREATED',
        projectId: input.projectId,
        metadata: {
          file_id: file.id,
          file_group_id: current.file_group_id,
          file_name: file.file_name,
          version: file.version,
          previous_file_name: current.file_name,
        },
      });
      return { ok: true, value: this.mapFile(file) };
    });
  }

  async deleteFile(input: {
    actor: ProjectActor;
    projectId: string;
    fileId: string;
    now: Date;
  }): Promise<ProjectResult<{ storagePaths: string[] }>> {
    return this.prisma.$transaction(async (transaction) => {
      const access = await this.findEditableAccess(
        transaction,
        input.actor.id,
        input.projectId,
      );
      if (access.ok === false) {
        return this.failure(access.reason);
      }

      const file = await transaction.project_files.findFirst({
        where: { id: input.fileId, project_id: input.projectId },
        select: { file_group_id: true },
      });
      if (!file) {
        return this.failure('NOT_FOUND');
      }

      const versions = await transaction.$queryRaw<
        Array<{ storage_path: string }>
      >`
        DELETE FROM project_files
        WHERE project_id = ${input.projectId}::uuid
          AND file_group_id = ${file.file_group_id}::uuid
        RETURNING storage_path
      `;
      if (versions.length === 0) {
        return this.failure('NOT_FOUND');
      }

      await this.touchProject(transaction, input.projectId, input.now);
      await this.writeAudit(transaction, input.actor, {
        action: 'PROJECT_FILE_DELETED',
        projectId: input.projectId,
        metadata: {
          file_group_id: file.file_group_id,
          deleted_versions: versions.length,
        },
      });
      return {
        ok: true,
        value: { storagePaths: versions.map((version) => version.storage_path) },
      };
    });
  }

  async listFiles(
    actorId: string,
    projectId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const files = await this.prisma.project_files.findMany({
      where: { project_id: projectId, is_current: true },
      select: fileSelect,
      orderBy: { created_at: 'desc' },
    });
    return { ok: true, value: files.map((file) => this.mapFile(file)) };
  }

  async listFileVersions(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<ProjectResult<ProjectFileRecord[]>> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return this.failure('NOT_FOUND');
    }
    const file = await this.prisma.project_files.findFirst({
      where: { id: fileId, project_id: projectId },
      select: { file_group_id: true },
    });
    if (!file) {
      return this.failure('NOT_FOUND');
    }
    const versions = await this.prisma.project_files.findMany({
      where: {
        project_id: projectId,
        file_group_id: file.file_group_id,
      },
      select: fileSelect,
      orderBy: { version: 'desc' },
    });
    return {
      ok: true,
      value: versions.map((version) => this.mapFile(version)),
    };
  }

  async findFileForDownload(
    actorId: string,
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null> {
    const access = await this.findAccess(this.prisma, actorId, projectId);
    if (!access) {
      return null;
    }
    const file = await this.prisma.project_files.findFirst({
      where: { id: fileId, project_id: projectId },
      select: {
        id: true,
        file_name: true,
        mime_type: true,
        storage_path: true,
      },
    });
    return file ? this.mapStoredFile(file) : null;
  }

  async findPublicFileForDownload(
    projectId: string,
    fileId: string,
  ): Promise<StoredProjectFile | null> {
    const file = await this.prisma.project_files.findFirst({
      where: {
        id: fileId,
        project_id: projectId,
        is_current: true,
        projects: { is: { status: project_status.PUBLISHED } },
      },
      select: {
        id: true,
        file_name: true,
        mime_type: true,
        storage_path: true,
      },
    });
    return file ? this.mapStoredFile(file) : null;
  }
}
