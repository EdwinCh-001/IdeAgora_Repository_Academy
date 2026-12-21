import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import {
  PROJECT_EMBEDDING_DIMENSIONS,
  type ProjectEmbedding,
  type ProjectEmbeddingProviderPort,
  type ProjectEmbeddingTask,
} from '../application/ports/project-discovery.port.js';

interface OllamaEmbeddingResponse {
  embeddings: number[][];
}

function isEmbeddingResponse(value: unknown): value is OllamaEmbeddingResponse {
  if (!value || typeof value !== 'object' || !('embeddings' in value)) {
    return false;
  }
  const embeddings = value.embeddings;
  return (
    Array.isArray(embeddings) &&
    embeddings.every(
      (embedding) =>
        Array.isArray(embedding) &&
        embedding.every((component) => typeof component === 'number'),
    )
  );
}

@Injectable()
export class OllamaEmbeddingProvider implements ProjectEmbeddingProviderPort {
  readonly modelId =
    process.env.OLLAMA_EMBEDDING_MODEL?.trim() || 'embeddinggemma';

  private readonly endpoint = this.getEndpoint();
  private readonly timeoutMs = this.getTimeoutMs();

  async embed(
    text: string,
    task: ProjectEmbeddingTask,
  ): Promise<ProjectEmbedding> {
    const [embedding] = await this.embedMany([text], task);
    return embedding;
  }

  async embedMany(
    texts: string[],
    task: ProjectEmbeddingTask,
  ): Promise<ProjectEmbedding[]> {
    if (texts.length === 0) return [];
    if (texts.some((text) => !text.trim())) {
      throw new Error('No se puede generar un embedding para texto vacío.');
    }

    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: this.modelId,
          input: texts.map(
            (text) => `task: ${task} | query: ${text.trim()}`,
          ),
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      if (
        error instanceof TypeError ||
        (error instanceof Error &&
          ['AbortError', 'TimeoutError'].includes(error.name))
      ) {
        throw new ServiceUnavailableException(
          'No se pudo conectar con Ollama. Verifica OLLAMA_BASE_URL y que el servicio esté activo.',
          { cause: error },
        );
      }
      throw error;
    }

    if (!response.ok) {
      throw new ServiceUnavailableException(
        `Ollama respondió ${response.status} al solicitar embeddings. ` +
          'Verifica que el modelo configurado esté descargado.',
      );
    }

    const payload: unknown = await response.json();
    if (!isEmbeddingResponse(payload) || payload.embeddings.length !== texts.length) {
      throw new Error('Ollama devolvió una respuesta de embeddings inválida.');
    }

    return payload.embeddings.map((embedding) => {
      if (
        embedding.length !== PROJECT_EMBEDDING_DIMENSIONS ||
        embedding.some((component) => !Number.isFinite(component))
      ) {
        throw new Error(
          `El modelo ${this.modelId} debe devolver vectores de ` +
            `${PROJECT_EMBEDDING_DIMENSIONS} dimensiones finitas.`,
        );
      }
      return embedding;
    });
  }

  private getEndpoint(): string {
    const baseUrl =
      process.env.OLLAMA_BASE_URL?.trim() || 'http://127.0.0.1:11434';
    return new URL('/api/embed', baseUrl).toString();
  }

  private getTimeoutMs(): number {
    const timeoutMs = Number(process.env.OLLAMA_TIMEOUT_MS ?? 120_000);
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1_000) {
      throw new Error('OLLAMA_TIMEOUT_MS debe ser un entero de al menos 1000.');
    }
    return timeoutMs;
  }
}
