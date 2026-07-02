import type { ApiComponentSchemaState } from '@/modules/api-components/domain/types/api-component-schema-state.interface';

/** Single component-schema read result with active document revision metadata. */
export interface GetApiComponentSchemaResult {
	readonly schema: ApiComponentSchemaState;
	readonly revision: number;
}
