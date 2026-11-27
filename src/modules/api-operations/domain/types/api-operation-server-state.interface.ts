import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiOperationMethod } from './api-operation-method.type';

/** Server Object attached directly to an OpenAPI operation. */
export interface ApiOperationServerState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly url: string;
	readonly description: string | null;
	readonly variables: OpenApiJsonObject | null;
	readonly rawServer: OpenApiJsonObject;
}
