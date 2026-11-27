import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** OpenAPI Media Type Object nested below one operation parameter's content map. */
export interface ApiParameterContentState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly mediaType: string;
	readonly schema: OpenApiJsonObject | null;
	readonly inlineExampleSet: boolean;
	readonly inlineExample?: OpenApiJsonValue;
	readonly namedExampleCount: number;
	readonly rawMediaType: OpenApiJsonObject;
}
