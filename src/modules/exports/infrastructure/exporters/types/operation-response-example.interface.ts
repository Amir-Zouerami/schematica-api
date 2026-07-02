import type { OpenApiJsonValue } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Portable response example extracted from OpenAPI content objects. Collection exporters use this
 * value to preserve several examples under one status code instead of collapsing them by status.
 */
export interface OperationResponseExample {
	readonly statusCode: string;
	readonly mediaType: string;
	readonly name: string;
	readonly body: OpenApiJsonValue;
	readonly description?: string;
}
