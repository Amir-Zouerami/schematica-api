import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/**
 * Component schema write input. `rawSchema` is the lossless path; field-level inputs are a small
 * convenience layer for simple schema editors and quick creation flows.
 */
export interface ApiComponentSchemaWriteInput {
	readonly name: string;
	readonly type?: string | null;
	readonly title?: string | null;
	readonly description?: string | null;
	readonly properties?: OpenApiJsonObject;
	readonly requiredPropertyNames?: readonly string[] | null;
	readonly rawSchema?: OpenApiJsonObject;
}
