import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Read model for one property nested inside a reusable component schema. */
export interface ApiComponentSchemaPropertyState {
	readonly name: string;
	readonly type: string | null;
	readonly description: string | null;
	readonly required: boolean;
	readonly rawSchema: OpenApiJsonObject;
}
