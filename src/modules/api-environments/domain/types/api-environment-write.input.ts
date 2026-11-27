import type { ApiEnvironmentVariableState } from './api-environment-variable-state.interface';

/** A variable as written. A secret whose value is omitted keeps the value it already has. */
export type ApiEnvironmentVariableInput = Omit<ApiEnvironmentVariableState, 'value'> & {
	readonly value?: string;
};

/** Input accepted by create/update use-cases after DTO translation. */
export interface ApiEnvironmentWriteInput {
	readonly name: string;
	readonly description?: string | null;
	readonly variables?: readonly ApiEnvironmentVariableInput[];
}
