/** Metadata fields the editor may override when copying an operation to a new location. */
export interface OperationDuplicateOverrides {
	readonly operationId?: string | null;
	readonly summary?: string | null;
}
