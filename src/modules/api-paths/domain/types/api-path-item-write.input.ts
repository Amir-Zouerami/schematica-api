import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Path-item fields that can be edited without replacing child operations. */
export interface ApiPathItemWriteInput {
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly parameters?: readonly OpenApiJsonObject[] | null;
	readonly servers?: readonly OpenApiJsonObject[] | null;
}
