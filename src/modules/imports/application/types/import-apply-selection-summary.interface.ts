/** Summary of selective import apply choices returned to the frontend after a successful apply. */
export interface ImportApplySelectionSummary {
	readonly selected: boolean;
	readonly includeMetadata: boolean;
	readonly pathCount: number;
	readonly operationCount: number;
	readonly schemaCount: number;
	readonly componentCount: number;
	readonly webhookCount: number;
}
