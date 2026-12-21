import { ServiceUnavailableException } from '@nestjs/common';
import { OllamaEmbeddingProvider } from './ollama-embedding.provider.js';

describe('OllamaEmbeddingProvider', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the configured local model and task prefix for batched embeddings', async () => {
    const vectors = [
      Array.from({ length: 768 }, () => 0.1),
      Array.from({ length: 768 }, () => 0.2),
    ];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ embeddings: vectors }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OllamaEmbeddingProvider();

    await expect(
      provider.embedMany(['Proyecto A', 'Proyecto B'], 'search_document'),
    ).resolves.toHaveLength(2);

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/embed$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          model: 'embeddinggemma',
          input: [
            'task: search_document | query: Proyecto A',
            'task: search_document | query: Proyecto B',
          ],
        }),
      }),
    );
  });

  it('rejects models whose vector dimensions do not match the pgvector schema', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ embeddings: [[0.1, 0.2]] }),
      }),
    );
    const provider = new OllamaEmbeddingProvider();

    await expect(provider.embed('Consulta', 'search_query')).rejects.toThrow(
      /768 dimensiones/,
    );
  });

  it('reports an unavailable local embedding service explicitly', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Connection refused')),
    );
    const provider = new OllamaEmbeddingProvider();

    await expect(
      provider.embed('Consulta', 'search_query'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
