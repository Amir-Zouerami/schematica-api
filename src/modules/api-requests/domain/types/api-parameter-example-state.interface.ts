import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** Named OpenAPI Example Object nested below one operation parameter. */
export interface ApiParameterExampleState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly name: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly value?: OpenApiJsonValue;
	readonly externalValue: string | null;
	readonly rawExample: OpenApiJsonObject;
}
