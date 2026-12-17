import type {
  ProjectCatalogFilters,
  ProjectRepository,
} from '../domain/project-repository.js';
import { ListPublicProjectsUseCase } from './list-public-projects.use-case.js';

const filters: ProjectCatalogFilters = {
  q: null,
  universityId: null,
  campusId: null,
  facultyId: null,
  careerId: null,
  keyword: null,
  page: 1,
  pageSize: 12,
  sort: 'recent',
};

describe('ListPublicProjectsUseCase', () => {
  it('returns the paginated public catalog from the repository', async () => {
    const page = {
      items: [],
      page: 1,
      pageSize: 12,
      total: 0,
      totalPages: 0,
    };
    const listPublicProjects = vi.fn().mockResolvedValue(page);
    const repository = {
      listPublicProjects,
    } as unknown as ProjectRepository;
    const useCase = new ListPublicProjectsUseCase(repository);

    await expect(useCase.execute(filters)).resolves.toBe(page);
    expect(listPublicProjects).toHaveBeenCalledWith(filters);
  });
});
