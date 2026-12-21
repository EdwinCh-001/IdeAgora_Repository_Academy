import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import {
  PROJECT_SEMANTIC_SEARCH,
  type ProjectSemanticSearchPort,
  type ProjectSemanticSearchQuery,
} from './ports/project-discovery.port.js';

@Injectable()
export class SearchSemanticProjectsUseCase {
  constructor(
    @Inject(PROJECT_SEMANTIC_SEARCH)
    private readonly semanticSearch: ProjectSemanticSearchPort,
  ) {}

  execute(query: ProjectSemanticSearchQuery) {
    const text = query.text.trim();
    if (text.length < 3) {
      throw new BadRequestException(
        'La búsqueda semántica requiere al menos 3 caracteres.',
      );
    }
    if (text.length > 500) {
      throw new BadRequestException(
        'La búsqueda semántica admite hasta 500 caracteres.',
      );
    }
    return this.semanticSearch.search({ ...query, text });
  }
}
