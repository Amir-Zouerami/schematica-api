import type { ExportGrouping } from './export-grouping.type';
import type { ExportSelectedOperationState } from './export-selected-operation-state.interface';

/**
 * Normalized export options consumed by exporter plugins. Defaults are applied in the use-case so
 * plugin implementations can stay deterministic and avoid transport-specific optional handling.
 */
export interface ExportEnvironmentVariableState {
	readonly key: string;
	readonly value: string;
	readonly enabled: boolean;
	readonly secret: boolean;
}

export interface ExportOptionsState {
	readonly includeResponseExamples: boolean;
	readonly includeSchemas: boolean;
	readonly includeEnvironment: boolean;
	readonly includeSecretEnvironmentValues: boolean;
	readonly grouping: ExportGrouping;
	readonly baseUrl: string;
	readonly environmentName: string | null;
	readonly environmentVariables: readonly ExportEnvironmentVariableState[];
	readonly selectedOperations: readonly ExportSelectedOperationState[];
}
