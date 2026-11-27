import { Injectable } from '@nestjs/common';

import type {
	ApiDocsComponentGroupState,
	ApiDocsComponentKind,
} from '@/modules/api-docs/domain/types/api-docs-component-state.interface';
import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiDocsViewer } from '@/modules/api-docs/domain/openapi-docs-viewer.service';

import type { ApiDocsProjectQuery } from '../types/api-docs-query.types';

import { ApiDocsDocumentLoader } from '../support/api-docs-document-loader';

/** Lists reusable OpenAPI components from a single component section. */
@Injectable()
export class ListApiDocsComponentsByKindUseCase implements UseCase<
	ApiDocsProjectQuery & { readonly kind: ApiDocsComponentKind },
	ApiDocsComponentGroupState
> {
	constructor(
		private readonly loader: ApiDocsDocumentLoader,
		private readonly viewer: OpenApiDocsViewer,
	) {}

	async execute(
		query: ApiDocsProjectQuery & { readonly kind: ApiDocsComponentKind },
	): Promise<ApiDocsComponentGroupState> {
		const currentDocument = await this.loader.load(query.projectId, query.actor);
		return this.viewer.listComponentsByKind(currentDocument.document, query.kind);
	}
}
