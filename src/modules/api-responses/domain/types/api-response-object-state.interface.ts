import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';
import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiResponseObjectKind } from './api-response-object-kind.type';

/** One named object under a response object's headers or links map. */
export interface ApiResponseObjectState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly statusCode: string;
	readonly kind: ApiResponseObjectKind;
	readonly name: string;
	readonly rawObject: OpenApiJsonObject;
}
