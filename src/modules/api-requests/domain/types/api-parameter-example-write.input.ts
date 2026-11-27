import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** Write input for one named OpenAPI Example Object below an operation parameter. */
export interface ApiParameterExampleWriteInput {
	readonly parameterName: string;
	readonly location: ApiParameterLocation;
	readonly name: string;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly value?: OpenApiJsonValue;
	readonly externalValue?: string | null;
	readonly rawExample?: OpenApiJsonObject;
}
