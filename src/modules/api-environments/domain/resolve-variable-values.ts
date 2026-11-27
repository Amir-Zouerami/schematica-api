import { DomainError } from '@/shared/domain/domain-error';

import type { ApiEnvironmentVariableState } from './types/api-environment-variable-state.interface';
import type { ApiEnvironmentVariableInput } from './types/api-environment-write.input';

/**
 * Fills in omitted values from what is stored. Secret values are never sent to clients with the
 * environment, so requiring them back would force retyping every secret on each edit.
 */
export function resolveVariableValues(
	incoming: readonly ApiEnvironmentVariableInput[],
	existing: readonly ApiEnvironmentVariableState[],
): readonly ApiEnvironmentVariableState[] {
	return incoming.map((variable) => {
		const stored = existing.find((candidate) => candidate.key === variable.key);
		const value = variable.value ?? stored?.value;
		if (value === undefined) {
			throw new DomainError('DOMAIN_RULE_VIOLATION', `${variable.key} needs a value.`);
		}
		return { ...variable, value };
	});
}
