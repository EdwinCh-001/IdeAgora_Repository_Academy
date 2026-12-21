import type { ProjectRecommendationPort } from './ports/project-discovery.port.js';
import { ListRecommendedProjectsUseCase } from './list-recommended-projects.use-case.js';

describe('ListRecommendedProjectsUseCase', () => {
  it('requests a bounded set of recommendations for the authenticated user', async () => {
    const result = { items: [], profileReady: true };
    const recommendations: ProjectRecommendationPort = {
      recommend: vi.fn().mockResolvedValue(result),
    };
    const useCase = new ListRecommendedProjectsUseCase(recommendations);

    await expect(useCase.execute('user-1')).resolves.toBe(result);
    expect(recommendations.recommend).toHaveBeenCalledWith({
      userId: 'user-1',
      limit: 8,
    });
  });
});
