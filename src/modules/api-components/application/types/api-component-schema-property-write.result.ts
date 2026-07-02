import type { ApiComponentSchemaState } from '@/modules/api-components/domain/types/api-component-schema-state.interface';

/** Write result returned by component-schema property mutations. */
export interface ApiComponentSchemaPropertyWriteResult {
	readonly schema: ApiComponentSchemaState;
	readonly revision: number;
}
