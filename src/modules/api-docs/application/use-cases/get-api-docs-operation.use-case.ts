import { Injectable } from '@nestjs/common';

import type { ApiDocsOperationDetailState } from '@/modules/api-docs/domain/types/api-docs-operation-detail-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsOperationQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Returns one operation detail model for the read-only docs viewer. */
@Injectable()
export class GetApiDocsOperationUseCase implements UseCase<
	ApiDocsOperationQuery,
	ApiDocsOperationDetailState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsOperationQuery): Promise<ApiDocsOperationDetailState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.getOperation(currentDocument.document, query.path, query.method);
	}
}
