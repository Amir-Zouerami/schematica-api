import type { ApiEnvironmentVariableState } from './api-environment-variable-state.interface';

/** Input accepted by create/update use-cases after DTO translation. */
export interface ApiEnvironmentWriteInput {
	readonly name: string;
	readonly description?: string | null;
	readonly variables?: readonly ApiEnvironmentVariableState[];
}
