import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** Operation parameter state projected from an OpenAPI operation. */
export interface ApiParameterState {
	readonly name: string;
	readonly location: ApiParameterLocation;
	readonly required: boolean;
	readonly description: string | null;
	readonly schema: OpenApiJsonObject | null;
	readonly exampleNames: readonly string[];
	readonly contentMediaTypes: readonly string[];
	readonly rawParameter: OpenApiJsonObject;
}
