import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Input used by the domain editor to create or replace an operation requestBody object. */
export interface ApiRequestBodyWriteInput {
	readonly required?: boolean | null;
	readonly description?: string | null;
	readonly mediaType?: string | null;
	readonly schema?: OpenApiJsonObject;
	readonly example?: OpenApiJsonValue;
	readonly rawRequestBody?: OpenApiJsonObject;
}
