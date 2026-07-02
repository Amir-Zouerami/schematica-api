import type { ApiComponentExampleState } from '@/modules/api-components/domain/types/api-component-example-state.interface';

/** Reusable component example list result. */
export interface ListApiComponentExamplesResult {
	readonly examples: readonly ApiComponentExampleState[];
	readonly revision: number;
}
