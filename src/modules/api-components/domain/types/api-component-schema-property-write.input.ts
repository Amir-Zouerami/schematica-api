import type { OpenApiJsonObject } from '@/modules/openapi-core/domain/types/openapi-json.type';

/** Field-level update input for a property inside `components.schemas.*.properties`. */
export interface ApiComponentSchemaPropertyWriteInput {
	readonly schemaName: string;
	readonly propertyName: string;
	readonly rawSchema: OpenApiJsonObject;
	readonly required?: boolean | null;
}
