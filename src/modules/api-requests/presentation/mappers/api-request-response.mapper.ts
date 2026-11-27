import type {
	DeleteApiParameterContentResult,
	UpsertApiParameterContentResult,
} from '@/modules/api-requests/application/types/api-parameter-content-command.types';
import type {
	GetApiParameterContentResult,
	ListApiParameterContentResult,
} from '@/modules/api-requests/application/types/api-parameter-content-query.types';
import type {
	DeleteApiParameterExampleResult,
	UpsertApiParameterExampleResult,
} from '@/modules/api-requests/application/types/api-parameter-example-command.types';
import type {
	GetApiParameterExampleResult,
	ListApiParameterExamplesResult,
} from '@/modules/api-requests/application/types/api-parameter-example-query.types';
import type {
	DeleteApiRequestEncodingResult,
	UpsertApiRequestEncodingResult,
} from '@/modules/api-requests/application/types/api-request-encoding-command.types';
import type {
	GetApiRequestEncodingResult,
	ListApiRequestEncodingsResult,
} from '@/modules/api-requests/application/types/api-request-encoding-query.types';
import type { ApiRequestExampleWriteResult } from '@/modules/api-requests/application/types/api-request-example-write.result';
import type { ApiRequestWriteResult } from '@/modules/api-requests/application/types/api-request-write.result';
import type { ApiRequestResult } from '@/modules/api-requests/application/types/api-request.result';
import type { DeleteApiRequestBodyExampleResult } from '@/modules/api-requests/application/types/delete-api-request-body-example.result';
import type { DeleteApiRequestPartResult } from '@/modules/api-requests/application/types/delete-api-request-part.result';
import type { ApiParameterContentState } from '@/modules/api-requests/domain/types/api-parameter-content-state.interface';
import type { ApiParameterExampleState } from '@/modules/api-requests/domain/types/api-parameter-example-state.interface';
import type { ApiParameterState } from '@/modules/api-requests/domain/types/api-parameter-state.interface';
import type { ApiRequestBodyState } from '@/modules/api-requests/domain/types/api-request-body-state.interface';
import type { ApiRequestContentState } from '@/modules/api-requests/domain/types/api-request-content-state.interface';
import type { ApiRequestEncodingState } from '@/modules/api-requests/domain/types/api-request-encoding-state.interface';
import type { ApiRequestExampleState } from '@/modules/api-requests/domain/types/api-request-example-state.interface';
import type { ApiRequestState } from '@/modules/api-requests/domain/types/api-request-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiParameterContentListResponseDto } from '../dto/api-parameter-content-list-response.dto';
import type { ApiParameterContentReadResponseDto } from '../dto/api-parameter-content-read-response.dto';
import type { ApiParameterContentResponseDto } from '../dto/api-parameter-content-response.dto';
import type { ApiParameterContentWriteResponseDto } from '../dto/api-parameter-content-write-response.dto';
import type { ApiParameterExampleListResponseDto } from '../dto/api-parameter-example-list-response.dto';
import type { ApiParameterExampleReadResponseDto } from '../dto/api-parameter-example-read-response.dto';
import type { ApiParameterExampleResponseDto } from '../dto/api-parameter-example-response.dto';
import type { ApiParameterExampleWriteResponseDto } from '../dto/api-parameter-example-write-response.dto';
import type { ApiParameterResponseDto } from '../dto/api-parameter-response.dto';
import type { ApiRequestBodyResponseDto } from '../dto/api-request-body-response.dto';
import type { ApiRequestContentResponseDto } from '../dto/api-request-content-response.dto';
import type { ApiRequestEncodingListResponseDto } from '../dto/api-request-encoding-list-response.dto';
import type { ApiRequestEncodingReadResponseDto } from '../dto/api-request-encoding-read-response.dto';
import type { ApiRequestEncodingResponseDto } from '../dto/api-request-encoding-response.dto';
import type { ApiRequestEncodingWriteResponseDto } from '../dto/api-request-encoding-write-response.dto';
import type { ApiRequestExampleResponseDto } from '../dto/api-request-example-response.dto';
import type { ApiRequestExampleWriteResponseDto } from '../dto/api-request-example-write-response.dto';
import type { ApiRequestReadResponseDto } from '../dto/api-request-read-response.dto';
import type { ApiRequestResponseDto } from '../dto/api-request-response.dto';
import type { ApiRequestWriteResponseDto } from '../dto/api-request-write-response.dto';
import type { DeleteApiParameterContentResponseDto } from '../dto/delete-api-parameter-content-response.dto';
import type { DeleteApiParameterExampleResponseDto } from '../dto/delete-api-parameter-example-response.dto';
import type { DeleteApiRequestBodyExampleResponseDto } from '../dto/delete-api-request-body-example-response.dto';
import type { DeleteApiRequestEncodingResponseDto } from '../dto/delete-api-request-encoding-response.dto';
import type { DeleteApiRequestPartResponseDto } from '../dto/delete-api-request-part-response.dto';

export function toApiRequestReadResponseDto(result: ApiRequestResult): ApiRequestReadResponseDto {
	return {
		request: toApiRequestResponseDto(result.request),
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiRequestWriteResponseDto(
	result: ApiRequestWriteResult,
): ApiRequestWriteResponseDto {
	return {
		request: toApiRequestResponseDto(result.request),
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toDeleteApiRequestPartResponseDto(
	result: DeleteApiRequestPartResult,
): DeleteApiRequestPartResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiParameterExampleResponseDto(
	example: ApiParameterExampleState,
): ApiParameterExampleResponseDto {
	return {
		path: example.path,
		method: example.method,
		parameterName: example.parameterName,
		location: example.location,
		name: example.name,
		summary: example.summary,
		description: example.description,
		...(example.value !== undefined ? { value: example.value } : {}),
		externalValue: example.externalValue,
		rawExample: example.rawExample,
	};
}

export function toApiParameterExampleListResponseDto(
	result: ListApiParameterExamplesResult,
): ApiParameterExampleListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		examples: result.examples.map(toApiParameterExampleResponseDto),
	};
}

export function toApiParameterExampleReadResponseDto(
	result: GetApiParameterExampleResult,
): ApiParameterExampleReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiParameterExampleResponseDto(result.example),
	};
}

export function toApiParameterExampleWriteResponseDto(
	result: UpsertApiParameterExampleResult,
): ApiParameterExampleWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiParameterExampleResponseDto(result.example),
	};
}

export function toDeleteApiParameterExampleResponseDto(
	result: DeleteApiParameterExampleResult,
): DeleteApiParameterExampleResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiParameterContentResponseDto(
	content: ApiParameterContentState,
): ApiParameterContentResponseDto {
	return {
		path: content.path,
		method: content.method,
		parameterName: content.parameterName,
		location: content.location,
		mediaType: content.mediaType,
		schema: content.schema,
		inlineExampleSet: content.inlineExampleSet,
		...(content.inlineExampleSet ? { inlineExample: content.inlineExample } : {}),
		namedExampleCount: content.namedExampleCount,
		rawMediaType: content.rawMediaType,
	};
}

export function toApiParameterContentListResponseDto(
	result: ListApiParameterContentResult,
): ApiParameterContentListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		content: result.content.map(toApiParameterContentResponseDto),
	};
}

export function toApiParameterContentReadResponseDto(
	result: GetApiParameterContentResult,
): ApiParameterContentReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		content: toApiParameterContentResponseDto(result.content),
	};
}

export function toApiParameterContentWriteResponseDto(
	result: UpsertApiParameterContentResult,
): ApiParameterContentWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		content: toApiParameterContentResponseDto(result.content),
	};
}

export function toDeleteApiParameterContentResponseDto(
	result: DeleteApiParameterContentResult,
): DeleteApiParameterContentResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiRequestExampleResponseDto(
	example: ApiRequestExampleState,
): ApiRequestExampleResponseDto {
	return {
		path: example.path,
		method: example.method,
		mediaType: example.mediaType,
		name: example.name,
		summary: example.summary,
		description: example.description,
		...(example.value !== undefined ? { value: example.value } : {}),
		externalValue: example.externalValue,
		rawExample: example.rawExample,
	};
}

export function toApiRequestExampleWriteResponseDto(
	result: ApiRequestExampleWriteResult,
): ApiRequestExampleWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiRequestExampleResponseDto(result.example),
	};
}

export function toDeleteApiRequestBodyExampleResponseDto(
	result: DeleteApiRequestBodyExampleResult,
): DeleteApiRequestBodyExampleResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

export function toApiRequestEncodingResponseDto(
	encoding: ApiRequestEncodingState,
): ApiRequestEncodingResponseDto {
	return {
		path: encoding.path,
		method: encoding.method,
		mediaType: encoding.mediaType,
		propertyName: encoding.propertyName,
		contentType: encoding.contentType,
		headerNames: [...encoding.headerNames],
		style: encoding.style,
		explode: encoding.explode,
		allowReserved: encoding.allowReserved,
		rawEncoding: encoding.rawEncoding,
	};
}

export function toApiRequestEncodingListResponseDto(
	result: ListApiRequestEncodingsResult,
): ApiRequestEncodingListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		encodings: result.encodings.map(toApiRequestEncodingResponseDto),
	};
}

export function toApiRequestEncodingReadResponseDto(
	result: GetApiRequestEncodingResult,
): ApiRequestEncodingReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		encoding: toApiRequestEncodingResponseDto(result.encoding),
	};
}

export function toApiRequestEncodingWriteResponseDto(
	result: UpsertApiRequestEncodingResult,
): ApiRequestEncodingWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		encoding: toApiRequestEncodingResponseDto(result.encoding),
	};
}

export function toDeleteApiRequestEncodingResponseDto(
	result: DeleteApiRequestEncodingResult,
): DeleteApiRequestEncodingResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}

function toApiRequestResponseDto(request: ApiRequestState): ApiRequestResponseDto {
	return {
		path: request.path,
		method: request.method,
		parameters: request.parameters.map(toApiParameterResponseDto),
		requestBody:
			request.requestBody === null ? null : toApiRequestBodyResponseDto(request.requestBody),
	};
}

function toApiParameterResponseDto(parameter: ApiParameterState): ApiParameterResponseDto {
	return {
		name: parameter.name,
		location: parameter.location,
		required: parameter.required,
		description: parameter.description,
		schema: parameter.schema,
		exampleNames: parameter.exampleNames,
		contentMediaTypes: parameter.contentMediaTypes,
		rawParameter: parameter.rawParameter,
	};
}

function toApiRequestBodyResponseDto(requestBody: ApiRequestBodyState): ApiRequestBodyResponseDto {
	return {
		required: requestBody.required,
		description: requestBody.description,
		contentMediaTypes: requestBody.contentMediaTypes,
		content: requestBody.content.map(toApiRequestContentResponseDto),
		rawRequestBody: requestBody.rawRequestBody,
	};
}

function toApiRequestContentResponseDto(
	content: ApiRequestContentState,
): ApiRequestContentResponseDto {
	return {
		mediaType: content.mediaType,
		schema: content.schema,
		inlineExampleSet: content.inlineExampleSet,
		...(content.inlineExampleSet ? { inlineExample: content.inlineExample } : {}),
		namedExampleCount: content.namedExampleCount,
		encodingNames: content.encodingNames,
		rawMediaType: content.rawMediaType,
	};
}
