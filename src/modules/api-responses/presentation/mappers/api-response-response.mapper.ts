import type { ApiResponseExampleWriteResult } from '@/modules/api-responses/application/types/api-response-example-write.result';
import type {
	DeleteApiResponseObjectResult,
	UpsertApiResponseObjectResult,
} from '@/modules/api-responses/application/types/api-response-object-command.types';
import type {
	GetApiResponseObjectResult,
	ListApiResponseObjectsResult,
} from '@/modules/api-responses/application/types/api-response-object-query.types';
import type { ApiResponseWriteResult } from '@/modules/api-responses/application/types/api-response-write.result';
import type { DeleteApiResponseExampleResult } from '@/modules/api-responses/application/types/delete-api-response-example.result';
import type { DeleteApiResponseResult } from '@/modules/api-responses/application/types/delete-api-response.result';
import type { ListApiResponsesResult } from '@/modules/api-responses/application/types/list-api-responses.result';
import type { ApiResponseContentState } from '@/modules/api-responses/domain/types/api-response-content-state.interface';
import type { ApiResponseDetailState } from '@/modules/api-responses/domain/types/api-response-detail-state.interface';
import type { ApiResponseExampleState } from '@/modules/api-responses/domain/types/api-response-example-state.interface';
import type { ApiResponseObjectState } from '@/modules/api-responses/domain/types/api-response-object-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiResponseContentResponseDto } from '../dto/api-response-content-response.dto';
import type { ApiResponseDetailResponseDto } from '../dto/api-response-detail-response.dto';
import type { ApiResponseExampleResponseDto } from '../dto/api-response-example-response.dto';
import type { ApiResponseExampleWriteResponseDto } from '../dto/api-response-example-write-response.dto';
import type { ApiResponseListResponseDto } from '../dto/api-response-list-response.dto';
import type { ApiResponseObjectListResponseDto } from '../dto/api-response-object-list-response.dto';
import type { ApiResponseObjectReadResponseDto } from '../dto/api-response-object-read-response.dto';
import type { ApiResponseObjectResponseDto } from '../dto/api-response-object-response.dto';
import type { ApiResponseObjectWriteResponseDto } from '../dto/api-response-object-write-response.dto';
import type { ApiResponseWriteResponseDto } from '../dto/api-response-write-response.dto';
import type { DeleteApiResponseExampleResponseDto } from '../dto/delete-api-response-example-response.dto';
import type { DeleteApiResponseObjectResponseDto } from '../dto/delete-api-response-object-response.dto';
import type { DeleteApiResponseResponseDto } from '../dto/delete-api-response-response.dto';

/** Maps response editor application models to HTTP DTOs. */
export function toApiResponseDetailResponseDto(
	response: ApiResponseDetailState,
): ApiResponseDetailResponseDto {
	return {
		path: response.path,
		method: response.method,
		statusCode: response.statusCode,
		description: response.description,
		headerNames: [...response.headerNames],
		linkNames: [...response.linkNames],
		mediaTypes: [...response.mediaTypes],
		content: response.content.map(toApiResponseContentResponseDto),
		exampleCount: response.exampleCount,
		rawResponse: response.rawResponse,
	};
}

function toApiResponseContentResponseDto(
	content: ApiResponseContentState,
): ApiResponseContentResponseDto {
	return {
		mediaType: content.mediaType,
		schema: content.schema,
		inlineExampleSet: content.inlineExampleSet,
		...(content.inlineExampleSet ? { inlineExample: content.inlineExample } : {}),
		namedExampleCount: content.namedExampleCount,
		encodingNames: [...content.encodingNames],
		rawMediaType: content.rawMediaType,
	};
}

export function toApiResponseListResponseDto(
	result: ListApiResponsesResult,
): ApiResponseListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		responses: result.responses.map(toApiResponseDetailResponseDto),
	};
}

export function toApiResponseWriteResponseDto(
	result: ApiResponseWriteResult,
): ApiResponseWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		response: toApiResponseDetailResponseDto(result.response),
	};
}

export function toDeleteApiResponseResponseDto(
	result: DeleteApiResponseResult,
): DeleteApiResponseResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiResponseExampleResponseDto(
	example: ApiResponseExampleState,
): ApiResponseExampleResponseDto {
	return {
		path: example.path,
		method: example.method,
		statusCode: example.statusCode,
		mediaType: example.mediaType,
		name: example.name,
		summary: example.summary,
		description: example.description,
		...(example.value !== undefined ? { value: example.value } : {}),
		externalValue: example.externalValue,
		rawExample: example.rawExample,
	};
}

export function toApiResponseExampleWriteResponseDto(
	result: ApiResponseExampleWriteResult,
): ApiResponseExampleWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiResponseExampleResponseDto(result.example),
	};
}

export function toDeleteApiResponseExampleResponseDto(
	result: DeleteApiResponseExampleResult,
): DeleteApiResponseExampleResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiResponseObjectResponseDto(
	object: ApiResponseObjectState,
): ApiResponseObjectResponseDto {
	return {
		path: object.path,
		method: object.method,
		statusCode: object.statusCode,
		kind: object.kind,
		name: object.name,
		rawObject: object.rawObject,
	};
}

export function toApiResponseObjectListResponseDto(
	result: ListApiResponseObjectsResult,
): ApiResponseObjectListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		objects: result.objects.map(toApiResponseObjectResponseDto),
	};
}

export function toApiResponseObjectReadResponseDto(
	result: GetApiResponseObjectResult,
): ApiResponseObjectReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		object: toApiResponseObjectResponseDto(result.object),
	};
}

export function toApiResponseObjectWriteResponseDto(
	result: UpsertApiResponseObjectResult,
): ApiResponseObjectWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		object: toApiResponseObjectResponseDto(result.object),
	};
}

export function toDeleteApiResponseObjectResponseDto(
	result: DeleteApiResponseObjectResult,
): DeleteApiResponseObjectResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
