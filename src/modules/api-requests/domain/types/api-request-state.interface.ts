import type { ApiOperationMethod } from '@/modules/api-operations/domain/types/api-operation-method.type';

import type { ApiParameterState } from './api-parameter-state.interface';
import type { ApiRequestBodyState } from './api-request-body-state.interface';

/** Request-side editor projection for one OpenAPI operation. */
export interface ApiRequestState {
	readonly path: string;
	readonly method: ApiOperationMethod;
	readonly parameters: readonly ApiParameterState[];
	readonly requestBody: ApiRequestBodyState | null;
}
