import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiDocsMethod } from './api-docs-method.type';

/** Compact webhook Path Item Object entry shown in the docs viewer. */
export interface ApiDocsWebhookSummaryState {
	readonly name: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly methods: readonly ApiDocsMethod[];
	readonly operationCount: number;
}

/** Full webhook Path Item Object detail returned by the docs viewer. */
export interface ApiDocsWebhookDetailState extends ApiDocsWebhookSummaryState {
	readonly operations: readonly ApiDocsWebhookOperationState[];
	readonly rawWebhook: OpenApiJsonObject;
}

/** Operation summary nested under a top-level OpenAPI 3.1 webhook. */
export interface ApiDocsWebhookOperationState {
	readonly method: ApiDocsMethod;
	readonly operationId: string | null;
	readonly summary: string | null;
	readonly description: string | null;
	readonly tags: readonly string[];
	readonly deprecated: boolean;
}
