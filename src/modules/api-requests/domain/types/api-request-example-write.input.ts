import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Write input for one named requestBody example. */
export interface ApiRequestExampleWriteInput {
	readonly mediaType: string;
	readonly name: string;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly value?: OpenApiJsonValue;
	readonly externalValue?: string | null;
	readonly rawExample?: OpenApiJsonObject;
}
