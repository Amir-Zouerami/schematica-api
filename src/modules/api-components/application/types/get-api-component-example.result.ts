import type { ApiComponentExampleState } from '@/modules/api-components/domain/types/api-component-example-state.interface';

/** Reusable component example read result. */
export interface GetApiComponentExampleResult {
	readonly example: ApiComponentExampleState;
	readonly revision: number;
}
