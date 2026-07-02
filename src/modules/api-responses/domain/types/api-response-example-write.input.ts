import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Example write input. Either value or externalValue may be used; OpenAPI examples are intentionally
 * JSON-value permissive because realistic examples often do not match an already-modeled schema yet.
 */
export interface ApiResponseExampleWriteInput {
	readonly mediaType: string;
	readonly name: string;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly value?: OpenApiJsonValue;
	readonly externalValue?: string | null;
	readonly rawExample?: OpenApiJsonObject;
}
