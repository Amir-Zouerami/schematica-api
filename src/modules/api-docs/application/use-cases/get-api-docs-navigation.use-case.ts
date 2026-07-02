import { Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';
import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';
import type { ApiDocsNavigationState } from '@/modules/api-docs/domain/types/api-docs-navigation-state.interface';
import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';
import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

/** Builds grouped operation navigation for the API docs viewer. */
@Injectable()
export class GetApiDocsNavigationUseCase implements UseCase<
	ApiDocsProjectQuery,
	ApiDocsNavigationState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsProjectQuery): Promise<ApiDocsNavigationState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.buildNavigation(currentDocument.document);
	}
}
