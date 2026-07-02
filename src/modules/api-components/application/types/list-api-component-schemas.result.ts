import type { ApiComponentSchemaState } from '@/modules/api-components/domain/types/api-component-schema-state.interface';

/** Component-schema list result with the active document revision for editor ETag continuation. */
export interface ListApiComponentSchemasResult {
	readonly schemas: readonly ApiComponentSchemaState[];
	readonly revision: number;
}
