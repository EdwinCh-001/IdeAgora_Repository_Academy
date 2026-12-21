import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  type ProjectFileRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectFileVersionsUseCase {
  constructor(
    @Inject(PROJECT_FILE_REPOSITORY)
    private readonly repository: ProjectFileRepository,
  ) {}

  async execute(actorId: string, projectId: string, fileId: string) {
    const result = await this.repository.listFileVersions(
      actorId,
      projectId,
      fileId,
    );
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
