import { Injectable } from '@nestjs/common';

import type { ApiDocsWebhookSummaryState } from '@/modules/api-docs/domain/types/api-docs-webhook-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Lists top-level OpenAPI 3.1 webhooks for the read-only docs viewer. */
@Injectable()
export class ListApiDocsWebhooksUseCase implements UseCase<
	ApiDocsProjectQuery,
	readonly ApiDocsWebhookSummaryState[]
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsProjectQuery): Promise<readonly ApiDocsWebhookSummaryState[]> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.listWebhooks(currentDocument.document);
	}
}
