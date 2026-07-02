import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Input used by the request editor to create or replace one requestBody content media type. */
export interface ApiRequestContentWriteInput {
	readonly mediaType: string;
	readonly schema?: OpenApiJsonObject | null;
	readonly example?: OpenApiJsonValue;
	readonly rawMediaType?: OpenApiJsonObject;
}
