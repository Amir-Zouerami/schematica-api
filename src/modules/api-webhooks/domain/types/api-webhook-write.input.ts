import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Webhook Path Item Object fields that can be edited without replacing child operations. */
export interface ApiWebhookWriteInput {
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly parameters?: readonly OpenApiJsonObject[] | null;
	readonly servers?: readonly OpenApiJsonObject[] | null;
}
