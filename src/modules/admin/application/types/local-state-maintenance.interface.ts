import type { JsonStoreProvider } from '@/platform/persistence/types/json-store-provider.type';

export type LocalStateIntegrityIssueCode =
	| 'INVALID_JSON'
	| 'INVALID_COLLECTION_FILE'
	| 'INVALID_RECORD'
	| 'DUPLICATE_RECORD_IDENTITY'
	| 'ORPHAN_TEMPORARY_FILE';

export interface LocalStateIntegrityIssue {
	readonly code: LocalStateIntegrityIssueCode;
	readonly message: string;
	readonly collectionName: string | null;
	readonly recordIndex: number | null;
	readonly fileName: string | null;
}

export interface LocalStateCollectionIntegrity {
	readonly name: string;
	readonly exists: boolean;
	readonly valid: boolean;
	readonly itemCount: number;
	readonly malformedRecordCount: number;
	readonly duplicateIdentityCount: number;
	readonly sizeBytes: number;
	readonly updatedAt: string | null;
	readonly issues: readonly LocalStateIntegrityIssue[];
}

export interface LocalStateIntegrityReport {
	readonly checkedAt: string;
	readonly provider: JsonStoreProvider;
	readonly rootDir: string;
	readonly transactional: boolean;
	readonly schemaVersion: number | null;
	readonly schemaInitializedAt: string | null;
	readonly schemaUpdatedAt: string | null;
	readonly schemaMigrationCount: number | null;
	readonly valid: boolean;
	readonly collectionCount: number;
	readonly existingCollectionCount: number;
	readonly recordCount: number;
	readonly issueCount: number;
	readonly temporaryFileCount: number;
	readonly collections: readonly LocalStateCollectionIntegrity[];
	readonly issues: readonly LocalStateIntegrityIssue[];
}

export interface LocalStateCompactionCommand {
	readonly dryRun: boolean;
	readonly collections?: readonly string[];
}

export interface LocalStateCollectionCompactionResult {
	readonly name: string;
	readonly exists: boolean;
	readonly compacted: boolean;
	readonly skippedReason: string | null;
	readonly beforeCount: number;
	readonly afterCount: number;
	readonly removedMalformedRecordCount: number;
	readonly duplicateIdentityCount: number;
}

export interface LocalStateCompactionResult {
	readonly compactedAt: string;
	readonly provider: JsonStoreProvider;
	readonly rootDir: string;
	readonly dryRun: boolean;
	readonly collectionCount: number;
	readonly compactedCollectionCount: number;
	readonly skippedCollectionCount: number;
	readonly beforeRecordCount: number;
	readonly afterRecordCount: number;
	readonly removedMalformedRecordCount: number;
	readonly duplicateIdentityCount: number;
	readonly integrity: LocalStateIntegrityReport;
	readonly collections: readonly LocalStateCollectionCompactionResult[];
}

export interface LocalStateMaintenanceRepository {
	checkIntegrity(): Promise<LocalStateIntegrityReport>;
	compact(command: LocalStateCompactionCommand): Promise<LocalStateCompactionResult>;
}
