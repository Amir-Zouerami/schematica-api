import type {
	OpenApiJsonObject,
	OpenApiJsonValue,
} from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Reusable OpenAPI component example state. */
export interface ApiComponentExampleState {
	readonly name: string;
	readonly summary: string | null;
	readonly description: string | null;
	readonly value: OpenApiJsonValue | undefined;
	readonly externalValue: string | null;
	readonly rawExample: OpenApiJsonObject;
}
