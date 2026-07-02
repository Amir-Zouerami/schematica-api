import type { ApiComponentSchemaState } from '@/modules/api-components/domain/types/api-component-schema-state.interface';

/** Write result for component-schema upserts. */
export interface UpsertApiComponentSchemaResult {
	readonly schema: ApiComponentSchemaState;
	readonly revision: number;
}
