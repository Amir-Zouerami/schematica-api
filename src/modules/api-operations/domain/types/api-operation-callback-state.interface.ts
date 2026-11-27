import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiOperationMethod } from './api-operation-method.type';

/** Named Callback Object attached directly to an OpenAPI operation. */
export interface ApiOperationCallbackState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly name: string;
	readonly rawCallback: OpenApiJsonObject;
}
