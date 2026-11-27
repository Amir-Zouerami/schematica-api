import { Injectable } from '@nestjs/common';

import type { ApiDocsComponentIndexState } from '@/modules/api-docs/domain/types/api-docs-component-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Lists all reusable OpenAPI component sections for the read-only docs viewer. */
@Injectable()
export class ListApiDocsComponentsUseCase implements UseCase<
	ApiDocsProjectQuery,
	ApiDocsComponentIndexState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsProjectQuery): Promise<ApiDocsComponentIndexState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.listComponents(currentDocument.document);
	}
}
