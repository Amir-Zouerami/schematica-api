import type { ApiOperationResponseState } from './api-operation-response-state.interface';

/**
 * Read model for responses attached to one OpenAPI operation. This is optimized for the editor and
 * viewer layers, not for persistence; durable storage may normalize the same data differently.
 */
export interface ApiOperationResponseGroupState {
	readonly path: string;
	readonly method: string;
	readonly operationId?: string;
	readonly summary?: string;
	readonly responses: readonly ApiOperationResponseState[];
}
