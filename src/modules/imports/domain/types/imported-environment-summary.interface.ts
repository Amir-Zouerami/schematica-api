/** What an import brings in the way of environments, without the values. */
export interface ImportedEnvironmentSummary {
	readonly name: string;
	readonly variableCount: number;
	readonly secretCount: number;
}
