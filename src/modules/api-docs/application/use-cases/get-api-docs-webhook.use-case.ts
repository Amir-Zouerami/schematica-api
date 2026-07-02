import { Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';
import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';
import type { ApiDocsWebhookDetailState } from '@/modules/api-docs/domain/types/api-docs-webhook-state.interface';
import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';
import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

/** Returns one top-level OpenAPI 3.1 webhook detail model for the docs viewer. */
@Injectable()
export class GetApiDocsWebhookUseCase implements UseCase<
	ApiDocsProjectQuery & { readonly name: string },
	ApiDocsWebhookDetailState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(
		query: ApiDocsProjectQuery & { readonly name: string },
	): Promise<ApiDocsWebhookDetailState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.getWebhook(currentDocument.document, query.name);
	}
}
