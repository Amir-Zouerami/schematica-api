import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

import type { ApiComponentSchemaPropertyState } from './api-component-schema-property-state.interface';

/**
 * Read model for one reusable schema under `components.schemas`. It exposes common fields for the UI
 * while preserving the raw schema object for advanced JSON-schema/OpenAPI constructs.
 */
export interface ApiComponentSchemaState {
	readonly name: string;
	readonly type: string | null;
	readonly title: string | null;
	readonly description: string | null;
	readonly propertyNames: readonly string[];
	readonly requiredPropertyNames: readonly string[];
	readonly properties: readonly ApiComponentSchemaPropertyState[];
	readonly rawSchema: OpenApiJsonObject;
}
