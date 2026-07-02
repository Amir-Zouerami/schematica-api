import type { ApiComponentExampleState } from '@/modules/api-components/domain/types/api-component-example-state.interface';

/** Result returned after creating or replacing a reusable component example. */
export interface UpsertApiComponentExampleResult {
	readonly example: ApiComponentExampleState;
	readonly revision: number;
}
