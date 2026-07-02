import type { JsonStoreSnapshotCollection } from './json-store-snapshot.interface';

export type JsonStoreRestoreMode = 'merge' | 'replace';

export interface JsonStoreSnapshotValidationIssue {
	readonly code:
		| 'INVALID_VERSION'
		| 'INVALID_COLLECTION'
		| 'INVALID_RECORD'
		| 'DUPLICATE_COLLECTION';
	readonly message: string;
	readonly collectionName: string | null;
	readonly recordIndex: number | null;
}

export interface JsonStoreRestoreCollectionSummary {
	readonly name: string;
	readonly incomingCount: number;
	readonly existingCount: number;
	readonly writtenCount: number;
	readonly insertedCount: number;
	readonly replacedCount: number;
	readonly skippedCount: number;
}

export interface JsonStoreSnapshotValidationResult {
	readonly valid: boolean;
	readonly version: number | null;
	readonly exportedAt: string | null;
	readonly collectionCount: number;
	readonly recordCount: number;
	readonly collections: readonly JsonStoreRestoreCollectionSummary[];
	readonly issues: readonly JsonStoreSnapshotValidationIssue[];
}

export interface JsonStoreRestoreOptions {
	readonly mode: JsonStoreRestoreMode;
	readonly dryRun: boolean;
}

export interface JsonStoreRestoreResult extends JsonStoreSnapshotValidationResult {
	readonly mode: JsonStoreRestoreMode;
	readonly dryRun: boolean;
	readonly restoredAt: string;
}

export interface ParsedJsonStoreSnapshot {
	readonly version: 1;
	readonly exportedAt: string;
	readonly collections: readonly JsonStoreSnapshotCollection[];
}
