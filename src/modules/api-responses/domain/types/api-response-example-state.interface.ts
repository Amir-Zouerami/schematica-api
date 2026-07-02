import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Named response example nested below an operation, status code, and media type. */
export interface ApiResponseExampleState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
	readonly mediaType: string;
	readonly name: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly value: OpenApiJsonValue | undefined;
	readonly externalValue: string | null;
	readonly rawExample: OpenApiJsonObject;
}
