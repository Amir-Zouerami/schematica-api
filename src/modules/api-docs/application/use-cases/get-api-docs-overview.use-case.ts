import { Injectable } from '@nestjs/common';

import type { ApiDocsOverviewState } from '@/modules/api-docs/domain/types/api-docs-overview-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Returns the complete docs viewer overview model for a project API document. */
@Injectable()
export class GetApiDocsOverviewUseCase implements UseCase<
	ApiDocsProjectQuery,
	ApiDocsOverviewState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsProjectQuery): Promise<ApiDocsOverviewState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.buildOverview(currentDocument.document);
	}
}
