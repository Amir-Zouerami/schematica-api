import type { ApiComponentSchemaPropertyWriteResult } from '@/modules/api-components/application/types/api-component-schema-property-write.result';
import type { DeleteApiComponentSchemaResult } from '@/modules/api-components/application/types/delete-api-component-schema.result';
import type { GetApiComponentSchemaResult } from '@/modules/api-components/application/types/get-api-component-schema.result';
import type { ListApiComponentSchemasResult } from '@/modules/api-components/application/types/list-api-component-schemas.result';
import type { UpsertApiComponentSchemaResult } from '@/modules/api-components/application/types/upsert-api-component-schema.result';
import type { ApiComponentSchemaState } from '@/modules/api-components/domain/types/api-component-schema-state.interface';

import { formatApiDocumentEtag } from '@/modules/api-documents/application/support/api-document-etag';

import type { ApiComponentSchemaListResponseDto } from '../dto/api-component-schema-list-response.dto';
import type { ApiComponentSchemaReadResponseDto } from '../dto/api-component-schema-read-response.dto';
import type { ApiComponentSchemaResponseDto } from '../dto/api-component-schema-response.dto';
import type { ApiComponentSchemaWriteResponseDto } from '../dto/api-component-schema-write-response.dto';
import type { DeleteApiComponentSchemaResponseDto } from '../dto/delete-api-component-schema-response.dto';

/** Maps component-schema application read models to HTTP DTOs. */
export function toApiComponentSchemaResponseDto(
	schema: ApiComponentSchemaState,
): ApiComponentSchemaResponseDto {
	return {
		name: schema.name,
		type: schema.type,
		title: schema.title,
		description: schema.description,
		propertyNames: [...schema.propertyNames],
		requiredPropertyNames: [...schema.requiredPropertyNames],
		properties: schema.properties.map((property) => ({
			name: property.name,
			type: property.type,
			description: property.description,
			required: property.required,
			rawSchema: property.rawSchema,
		})),
		rawSchema: schema.rawSchema,
	};
}

export function toApiComponentSchemaListResponseDto(
	result: ListApiComponentSchemasResult,
): ApiComponentSchemaListResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		schemas: result.schemas.map(toApiComponentSchemaResponseDto),
	};
}

export function toApiComponentSchemaReadResponseDto(
	result: GetApiComponentSchemaResult,
): ApiComponentSchemaReadResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		schema: toApiComponentSchemaResponseDto(result.schema),
	};
}

export function toApiComponentSchemaWriteResponseDto(
	result: UpsertApiComponentSchemaResult | ApiComponentSchemaPropertyWriteResult,
): ApiComponentSchemaWriteResponseDto {
	return {
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
		schema: toApiComponentSchemaResponseDto(result.schema),
	};
}

export function toDeleteApiComponentSchemaResponseDto(
	result: DeleteApiComponentSchemaResult,
): DeleteApiComponentSchemaResponseDto {
	return {
		deleted: result.deleted,
		revision: result.revision,
		etag: formatApiDocumentEtag(result.revision),
	};
}
