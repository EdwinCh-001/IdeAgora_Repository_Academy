import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedRequest } from '../../../common/auth/authenticated-request.js';
import { Roles } from '../../../common/auth/roles.decorator.js';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../common/guards/roles.guard.js';
import { AddProjectFileVersionUseCase } from '../application/add-project-file-version.use-case.js';
import { DeleteProjectFileUseCase } from '../application/delete-project-file.use-case.js';
import { DownloadProjectFileUseCase } from '../application/download-project-file.use-case.js';
import { ListProjectFileVersionsUseCase } from '../application/list-project-file-versions.use-case.js';
import { ListProjectFilesUseCase } from '../application/list-project-files.use-case.js';
import { UploadProjectFileUseCase } from '../application/upload-project-file.use-case.js';
import {
  type UploadedProjectFile,
  MAX_PROJECT_FILE_SIZE,
} from '../application/ports/project-file-storage.port.js';
import { getProjectActor } from './project-actor.util.js';
import { UploadProjectFileDto } from './dto/upload-project-file.dto.js';

const PROJECT_FILE_INTERCEPTOR_LIMITS = {
  fileSize: MAX_PROJECT_FILE_SIZE,
  files: 1,
};

@Controller('projects')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('STUDENT', 'DIRECTOR')
export class ProjectFileController {
  constructor(
    private readonly uploadProjectFile: UploadProjectFileUseCase,
    private readonly addProjectFileVersion: AddProjectFileVersionUseCase,
    private readonly deleteProjectFile: DeleteProjectFileUseCase,
    private readonly listProjectFiles: ListProjectFilesUseCase,
    private readonly listProjectFileVersions: ListProjectFileVersionsUseCase,
    private readonly downloadProjectFile: DownloadProjectFileUseCase,
  ) {}

  @Post(':projectId/files')
  @UseInterceptors(
    FileInterceptor('file', { limits: PROJECT_FILE_INTERCEPTOR_LIMITS }),
  )
  upload(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @UploadedFile() file: UploadedProjectFile | undefined,
    @Body() body: UploadProjectFileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.uploadProjectFile.execute(
      getProjectActor(request),
      projectId,
      file,
      body.description ?? null,
    );
  }

  @Post(':projectId/files/:fileId/versions')
  @UseInterceptors(
    FileInterceptor('file', { limits: PROJECT_FILE_INTERCEPTOR_LIMITS }),
  )
  uploadVersion(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
    @UploadedFile() file: UploadedProjectFile | undefined,
    @Body() body: UploadProjectFileDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.addProjectFileVersion.execute(
      getProjectActor(request),
      projectId,
      fileId,
      file,
      body.description ?? null,
    );
  }

  @Delete(':projectId/files/:fileId')
  delete(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.deleteProjectFile.execute(
      getProjectActor(request),
      projectId,
      fileId,
    );
  }

  @Get(':projectId/files')
  list(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectFiles.execute(
      getProjectActor(request).id,
      projectId,
    );
  }

  @Get(':projectId/files/:fileId/versions')
  versions(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.listProjectFileVersions.execute(
      getProjectActor(request).id,
      projectId,
      fileId,
    );
  }

  @Get(':projectId/files/:fileId/download')
  async download(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
    @Req() request: AuthenticatedRequest,
  ): Promise<StreamableFile> {
    const file = await this.downloadProjectFile.execute(
      getProjectActor(request).id,
      projectId,
      fileId,
    );
    return new StreamableFile(file.content, {
      type: file.mimeType,
      disposition: `attachment; filename="${file.fileName.replace(/"/g, '')}"`,
    });
  }
}
