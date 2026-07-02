export type LocalStateRestoreMode = 'merge' | 'replace';

export interface LocalStateSnapshotValidationIssue {
	readonly code:
		| 'INVALID_VERSION'
		| 'INVALID_COLLECTION'
		| 'INVALID_RECORD'
		| 'DUPLICATE_COLLECTION';
	readonly message: string;
	readonly collectionName: string | null;
	readonly recordIndex: number | null;
}

export interface LocalStateRestoreCollectionSummary {
	readonly name: string;
	readonly incomingCount: number;
	readonly existingCount: number;
	readonly writtenCount: number;
	readonly insertedCount: number;
	readonly replacedCount: number;
	readonly skippedCount: number;
}

export interface LocalStateSnapshotValidationResult {
	readonly valid: boolean;
	readonly version: number | null;
	readonly exportedAt: string | null;
	readonly collectionCount: number;
	readonly recordCount: number;
	readonly collections: readonly LocalStateRestoreCollectionSummary[];
	readonly issues: readonly LocalStateSnapshotValidationIssue[];
}

export interface LocalStateRestoreResult extends LocalStateSnapshotValidationResult {
	readonly mode: LocalStateRestoreMode;
	readonly dryRun: boolean;
	readonly restoredAt: string;
}

export interface LocalStateRestoreCommand {
	readonly snapshot: unknown;
	readonly mode: LocalStateRestoreMode;
	readonly dryRun: boolean;
}
