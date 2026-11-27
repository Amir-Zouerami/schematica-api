import { Injectable } from '@nestjs/common';

import type { ApiDocsSearchState } from '@/modules/api-docs/domain/types/api-docs-search-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsSearchQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Runs a lightweight docs search over operations, tags, and reusable schemas. */
@Injectable()
export class SearchApiDocsUseCase implements UseCase<ApiDocsSearchQuery, ApiDocsSearchState> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsSearchQuery): Promise<ApiDocsSearchState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.search(currentDocument.document, query.query, query.limit);
	}
}
