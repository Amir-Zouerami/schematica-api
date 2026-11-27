import { Injectable } from '@nestjs/common';

import type { ApiDocsSchemaSummaryState } from '@/modules/api-docs/domain/types/api-docs-schema-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Lists component schemas as a docs viewer reference index. */
@Injectable()
export class ListApiDocsSchemasUseCase implements UseCase<
	ApiDocsProjectQuery,
	readonly ApiDocsSchemaSummaryState[]
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsProjectQuery): Promise<readonly ApiDocsSchemaSummaryState[]> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.listSchemas(currentDocument.document);
	}
}
