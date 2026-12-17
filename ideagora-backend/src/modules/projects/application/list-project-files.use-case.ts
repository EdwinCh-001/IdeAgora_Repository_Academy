import { Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_REPOSITORY,
  type ProjectRepository,
} from '../domain/project-repository.js';
import { throwProjectFailure } from './project-error.util.js';

@Injectable()
export class ListProjectFilesUseCase {
  constructor(
    @Inject(PROJECT_REPOSITORY)
    private readonly repository: ProjectRepository,
  ) {}

  async execute(actorId: string, projectId: string) {
    const result = await this.repository.listFiles(actorId, projectId);
    if (!result.ok) {
      throwProjectFailure(result.reason);
    }
    return result.value;
  }
}
