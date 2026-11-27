import type { DeleteApiComponentExampleResult } from '@/modules/api-components/application/types/delete-api-component-example.result';
import type { GetApiComponentExampleResult } from '@/modules/api-components/application/types/get-api-component-example.result';
import type { ListApiComponentExamplesResult } from '@/modules/api-components/application/types/list-api-component-examples.result';
import type { UpsertApiComponentExampleResult } from '@/modules/api-components/application/types/upsert-api-component-example.result';
import type { ApiComponentExampleState } from '@/modules/api-components/domain/types/api-component-example-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiComponentExampleListResponseDto } from '../dto/api-component-example-list-response.dto';
import type { ApiComponentExampleReadResponseDto } from '../dto/api-component-example-read-response.dto';
import type { ApiComponentExampleResponseDto } from '../dto/api-component-example-response.dto';
import type { ApiComponentExampleWriteResponseDto } from '../dto/api-component-example-write-response.dto';
import type { DeleteApiComponentExampleResponseDto } from '../dto/delete-api-component-example-response.dto';

/** Maps reusable component examples to HTTP DTOs. */
export function toApiComponentExampleResponseDto(
	example: ApiComponentExampleState,
): ApiComponentExampleResponseDto {
	return {
		name: example.name,
		summary: example.summary,
		description: example.description,
		...(example.value !== undefined ? { value: example.value } : {}),
		externalValue: example.externalValue,
		rawExample: example.rawExample,
	};
}

export function toApiComponentExampleListResponseDto(
	result: ListApiComponentExamplesResult,
): ApiComponentExampleListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		examples: result.examples.map(toApiComponentExampleResponseDto),
	};
}

export function toApiComponentExampleReadResponseDto(
	result: GetApiComponentExampleResult,
): ApiComponentExampleReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiComponentExampleResponseDto(result.example),
	};
}

export function toApiComponentExampleWriteResponseDto(
	result: UpsertApiComponentExampleResult,
): ApiComponentExampleWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		example: toApiComponentExampleResponseDto(result.example),
	};
}

export function toDeleteApiComponentExampleResponseDto(
	result: DeleteApiComponentExampleResult,
): DeleteApiComponentExampleResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
