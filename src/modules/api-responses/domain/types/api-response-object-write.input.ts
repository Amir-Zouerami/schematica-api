import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiResponseObjectKind } from './api-response-object-kind.type';

/** Raw nested response object write input for headers and links. */
export interface ApiResponseObjectWriteInput {
	readonly kind: ApiResponseObjectKind;
	readonly name: string;
	readonly rawObject: OpenApiJsonObject;
}
