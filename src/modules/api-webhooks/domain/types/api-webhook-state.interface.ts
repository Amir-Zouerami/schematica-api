import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Editor-facing webhook read model for webhook-level OpenAPI fields shared by operations. */
export interface ApiWebhookState {
	readonly name: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly operationMethods: readonly string[];
	readonly parameterCount: number;
	readonly serverCount: number;
	readonly parameters: readonly OpenApiJsonObject[];
	readonly servers: readonly OpenApiJsonObject[];
	readonly rawWebhook: OpenApiJsonObject;
}
