import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Content media-type write input for one OpenAPI response status. */
export interface ApiResponseContentWriteInput {
	readonly mediaType: string;
	readonly schema?: OpenApiJsonObject | null;
	readonly example?: OpenApiJsonValue;
	readonly rawMediaType?: OpenApiJsonObject;
}
