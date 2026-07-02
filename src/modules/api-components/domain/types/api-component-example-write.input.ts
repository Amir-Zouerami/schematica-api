import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Write input for one reusable OpenAPI component example. */
export interface ApiComponentExampleWriteInput {
	readonly name: string;
	readonly summary?: string | null;
	readonly description?: string | null;
	readonly value?: OpenApiJsonValue;
	readonly externalValue?: string | null;
	readonly rawExample?: OpenApiJsonObject;
}
