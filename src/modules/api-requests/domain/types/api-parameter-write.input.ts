import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiParameterLocation } from './api-parameter-location.type';

/** Input used by the domain editor to create or replace one operation parameter. */
export interface ApiParameterWriteInput {
	readonly name: string;
	readonly location: ApiParameterLocation;
	readonly required?: boolean | null;
	readonly description?: string | null;
	readonly schema?: OpenApiJsonObject;
	readonly rawParameter?: OpenApiJsonObject;
}
