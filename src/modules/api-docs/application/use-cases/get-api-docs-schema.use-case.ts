import { Injectable } from '@nestjs/common';

import type { ApiDocsSchemaDetailState } from '@/modules/api-docs/domain/types/api-docs-schema-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsSchemaQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Returns one reusable schema detail model for the docs viewer. */
@Injectable()
export class GetApiDocsSchemaUseCase implements UseCase<
	ApiDocsSchemaQuery,
	ApiDocsSchemaDetailState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(query: ApiDocsSchemaQuery): Promise<ApiDocsSchemaDetailState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.getSchema(currentDocument.document, query.name);
	}
}
