import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_FILE_REPOSITORY,
  type ProjectFileRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectFilesUseCase {
  constructor(
    @Inject(PROJECT_FILE_REPOSITORY)
    private readonly repository: ProjectFileRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listFiles(actorId, projectId);
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
