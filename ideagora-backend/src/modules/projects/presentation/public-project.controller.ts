import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard.js';
import { DownloadPublicProjectFileUseCase } from '../application/download-public-project-file.use-case.js';
import { GetPublicProjectUseCase } from '../application/get-public-project.use-case.js';
import { ListPublicProjectsUseCase } from '../application/list-public-projects.use-case.js';
import { ListPublicProjectFiltersUseCase } from '../application/list-public-project-filters.use-case.js';
import { SearchSemanticProjectsUseCase } from '../application/search-semantic-projects.use-case.js';
import { PublicProjectQueryDto } from './dto/public-project-query.dto.js';
import { SemanticProjectSearchDto } from './dto/semantic-project-search.dto.js';

@Controller('public/projects')
export class PublicProjectController {
  constructor(
    private readonly listPublicProjects: ListPublicProjectsUseCase,
    private readonly listPublicProjectFilters: ListPublicProjectFiltersUseCase,
    private readonly searchSemanticProjects: SearchSemanticProjectsUseCase,
    private readonly getPublicProject: GetPublicProjectUseCase,
    private readonly downloadPublicProjectFile: DownloadPublicProjectFileUseCase,
  ) {}

  @Get()
  list(@Query() query: PublicProjectQueryDto) {
    return this.listPublicProjects.execute({
      q: query.q?.trim() || null,
      universityId: query.universityId ?? null,
      campusId: query.campusId ?? null,
      facultyId: query.facultyId ?? null,
      careerId: query.careerId ?? null,
      keyword: query.keyword?.trim() || null,
      page: query.page,
      pageSize: query.pageSize,
      sort: query.sort,
    });
  }

  @Get('filters')
  filters() {
    return this.listPublicProjectFilters.execute();
  }

  @Get('semantic-search')
  async semanticSearch(@Query() query: SemanticProjectSearchDto) {
    const items = await this.searchSemanticProjects.execute({
      text: query.q,
      limit: query.limit,
      filters: {
        universityId: query.universityId,
        campusId: query.campusId,
        facultyId: query.facultyId,
        careerId: query.careerId,
        keyword: query.keyword,
      },
    });
    return { items };
  }

  @Get(':projectId')
  detail(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
  ) {
    return this.getPublicProject.execute(projectId);
  }

  @Get(':projectId/files/:fileId/download')
  @UseGuards(JwtAuthGuard)
  async download(
    @Param('projectId', new ParseUUIDPipe()) projectId: string,
    @Param('fileId', new ParseUUIDPipe()) fileId: string,
  ): Promise<StreamableFile> {
    const file = await this.downloadPublicProjectFile.execute(
      projectId,
      fileId,
    );
    return new StreamableFile(file.content, {
      type: file.mimeType,
      disposition: `attachment; filename="${file.fileName.replace(/"/g, '')}"`,
    });
  }
}
