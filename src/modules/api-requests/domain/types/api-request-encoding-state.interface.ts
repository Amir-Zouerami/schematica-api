import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Named OpenAPI Encoding Object nested below requestBody content for form/multipart fields. */
export interface ApiRequestEncodingState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly mediaType: string;
	readonly propertyName: string;
	readonly contentType: string | null;
	readonly headerNames: readonly string[];
	readonly style: string | null;
	readonly explode: boolean | null;
	readonly allowReserved: boolean | null;
	readonly rawEncoding: OpenApiJsonObject;
}
