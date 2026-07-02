import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Write input for one OpenAPI Encoding Object under a requestBody media type. */
export interface ApiRequestEncodingWriteInput {
	readonly mediaType: string;
	readonly propertyName: string;
	readonly rawEncoding: OpenApiJsonObject;
}
