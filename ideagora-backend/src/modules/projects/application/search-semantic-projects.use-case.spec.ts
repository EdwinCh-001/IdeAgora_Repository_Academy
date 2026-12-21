import { BadRequestException } from '@nestjs/common';
import type { ProjectSemanticSearchPort } from './ports/project-discovery.port.js';
import { SearchSemanticProjectsUseCase } from './search-semantic-projects.use-case.js';

describe('SearchSemanticProjectsUseCase', () => {
  it('rejects queries shorter than three characters', async () => {
    const semanticSearch: ProjectSemanticSearchPort = {
      search: vi.fn(),
    };
    const useCase = new SearchSemanticProjectsUseCase(semanticSearch);

    expect(() => useCase.execute({ text: ' a ', limit: 20 })).toThrow(
      BadRequestException,
    );
    expect(semanticSearch.search).not.toHaveBeenCalled();
  });

  it('trims text and preserves filters when delegating the search', async () => {
    const matches = [];
    const semanticSearch: ProjectSemanticSearchPort = {
      search: vi.fn().mockResolvedValue(matches),
    };
    const useCase = new SearchSemanticProjectsUseCase(semanticSearch);
    const query = {
      text: '  agricultura sostenible  ',
      limit: 12,
      filters: { universityId: 'university-1' },
    };

    await expect(useCase.execute(query)).resolves.toBe(matches);
    expect(semanticSearch.search).toHaveBeenCalledWith({
      ...query,
      text: 'agricultura sostenible',
    });
  });
});
