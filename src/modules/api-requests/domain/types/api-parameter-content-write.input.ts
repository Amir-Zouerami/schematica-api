import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** Write input for one OpenAPI Media Type Object below an operation parameter. */
export interface ApiParameterContentWriteInput {
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly mediaType: string;
	readonly schema?: OpenApiJsonObject;
	readonly example?: OpenApiJsonValue;
	readonly rawMediaType?: OpenApiJsonObject;
}
