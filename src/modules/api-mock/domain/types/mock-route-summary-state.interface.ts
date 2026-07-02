import type { MockOperationMethod } from './mock-operation-method.type';

/** Read model for one mockable OpenAPI operation. */
export interface MockRouteSummaryState {
	readonly pathTemplate: string;
	readonly method: MockOperationMethod;
	readonly operationId: string | null;
	readonly summary: string | null;
	readonly tags: readonly string[];
	readonly availableStatusCodes: readonly string[];
	readonly availableExamples: readonly MockExampleSummaryState[];
}

export interface MockExampleSummaryState {
	readonly statusCode: string;
	readonly mediaType: string;
	readonly name: string;
}
