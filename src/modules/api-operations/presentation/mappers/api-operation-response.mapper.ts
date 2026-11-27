import type { ApiOperationDetailResult } from '@/modules/api-operations/application/types/api-operation-detail.result';
import type { ApiOperationListResult } from '@/modules/api-operations/application/types/api-operation-list.result';
import type { ApiOperationWriteResult } from '@/modules/api-operations/application/types/api-operation-write.result';
import type { DeleteApiOperationResult } from '@/modules/api-operations/application/types/delete-api-operation.result';
import type { ApiOperationState } from '@/modules/api-operations/domain/types/api-operation-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiOperationDetailResponseDto } from '../dto/api-operation-detail-response.dto';
import type { ApiOperationListResponseDto } from '../dto/api-operation-list-response.dto';
import type { ApiOperationResponseDto } from '../dto/api-operation-response.dto';
import type { ApiOperationWriteResponseDto } from '../dto/api-operation-write-response.dto';
import type { DeleteApiOperationResponseDto } from '../dto/delete-api-operation-response.dto';

/**
 * Maps operation application read models into HTTP DTOs without reshaping raw OpenAPI operation JSON.
 */
export function toApiOperationResponseDto(operation: ApiOperationState): ApiOperationResponseDto {
	return {
		path: operation.path,
		method: operation.method,
		operationId: operation.operationId,
		summary: operation.summary,
		description: operation.description,
		tags: [...operation.tags],
		deprecated: operation.deprecated,
		externalDocs: operation.externalDocs,
		security:
			operation.security === null
				? null
				: operation.security.map((requirement) => ({ ...requirement })),
		servers:
			operation.servers === null ? null : operation.servers.map((server) => ({ ...server })),
		hasRequestBody: operation.hasRequestBody,
		callbackNames: [...operation.callbackNames],
		responseStatusCodes: [...operation.responseStatusCodes],
		rawOperation: operation.rawOperation,
	};
}

export function toApiOperationListResponseDto(
	result: ApiOperationListResult,
): ApiOperationListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		operations: result.operations.map(toApiOperationResponseDto),
	};
}

export function toApiOperationDetailResponseDto(
	result: ApiOperationDetailResult,
): ApiOperationDetailResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		operation: toApiOperationResponseDto(result.operation),
	};
}

export function toApiOperationWriteResponseDto(
	result: ApiOperationWriteResult,
): ApiOperationWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		operation: toApiOperationResponseDto(result.operation),
	};
}

export function toDeleteApiOperationResponseDto(
	result: DeleteApiOperationResult,
): DeleteApiOperationResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
