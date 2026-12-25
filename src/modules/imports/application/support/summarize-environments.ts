import type { ImportedEnvironmentSummary } from '@/modules/imports/domain/types/imported-environment-summary.interface';
import type { ImportedEnvironment } from '@/modules/imports/domain/types/imported-environment.interface';

export function summarizeEnvironments(
	environments: readonly ImportedEnvironment[],
): readonly ImportedEnvironmentSummary[] {
	return environments.map((environment) => ({
		name: environment.name,
		variableCount: environment.variables.length,
		secretCount: environment.variables.filter((variable) => variable.secret).length,
	}));
}
