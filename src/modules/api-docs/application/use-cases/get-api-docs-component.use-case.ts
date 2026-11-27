import { Injectable } from '@nestjs/common';

import type {
	ApiDocsComponentDetailState,
	ApiDocsComponentKind,
} from '@/modules/api-docs/domain/types/api-docs-component-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Returns one reusable OpenAPI component detail model for the docs viewer. */
@Injectable()
export class GetApiDocsComponentUseCase implements UseCase<
	ApiDocsProjectQuery & { readonly kind: ApiDocsComponentKind; readonly name: string },
	ApiDocsComponentDetailState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(
		query: ApiDocsProjectQuery & { readonly kind: ApiDocsComponentKind; readonly name: string },
	): Promise<ApiDocsComponentDetailState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.getComponent(currentDocument.document, query.kind, query.name);
	}
}
