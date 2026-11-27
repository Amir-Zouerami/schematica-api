import { Inject, Injectable } from '@nestjs/common';

import type { UseCase } from '@/shared/application/types/use-case.interface';

import { OpenApiResponseExtractor } from '@/modules/api-documents/domain/openapi-response-extractor.service';

import type { ListApiOperationResponsesQuery } from '../types/list-api-operation-responses.query';
import type { ListApiOperationResponsesResult } from '../types/list-api-operation-responses.result';

import { GetCurrentApiDocumentUseCase } from './get-current-api-document.use-case';

/**
 * Builds a response/example editor read model from the active OpenAPI document. This keeps examples
 * nested under status code and media type, preserving multiple 500 examples correctly.
 */
@Injectable()
export class ListApiOperationResponsesUseCase implements UseCase<
	ListApiOperationResponsesQuery,
	ListApiOperationResponsesResult
> {
	constructor(
		private readonly getCurrentDocument: GetCurrentApiDocumentUseCase,
		@Inject(OpenApiResponseExtractor)
		private readonly responseExtractor: OpenApiResponseExtractor,
	) {}

	async execute(query: ListApiOperationResponsesQuery): Promise<ListApiOperationResponsesResult> {
		const currentDocument = await this.getCurrentDocument.execute(query);

		return {
			operations: this.responseExtractor.extract(currentDocument.document.document),
		};
	}
}
