import type { JsonStoreCollectionKey } from './json-store-collection-key.type';
import type { JsonStoreProvider } from './json-store-provider.type';

export type JsonStoreIntegrityIssueCode =
	| 'INVALID_JSON'
	| 'INVALID_COLLECTION_FILE'
	| 'INVALID_RECORD'
	| 'DUPLICATE_RECORD_IDENTITY'
	| 'ORPHAN_TEMPORARY_FILE';

export interface JsonStoreIntegrityIssue {
	readonly code: JsonStoreIntegrityIssueCode;
	readonly message: string;
	readonly collectionName: string | null;
	readonly recordIndex: number | null;
	readonly fileName: string | null;
}

export interface JsonStoreCollectionIntegrity {
	readonly name: JsonStoreCollectionKey;
	readonly exists: boolean;
	readonly valid: boolean;
	readonly itemCount: number;
	readonly malformedRecordCount: number;
	readonly duplicateIdentityCount: number;
	readonly sizeBytes: number;
	readonly updatedAt: string | null;
	readonly issues: readonly JsonStoreIntegrityIssue[];
}

export interface JsonStoreIntegrityReport {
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
	readonly collections: readonly JsonStoreCollectionIntegrity[];
	readonly issues: readonly JsonStoreIntegrityIssue[];
}

export interface JsonStoreCompactionOptions {
	readonly dryRun: boolean;
	readonly collections?: readonly string[];
}

export interface JsonStoreCollectionCompactionResult {
	readonly name: JsonStoreCollectionKey;
	readonly exists: boolean;
	readonly compacted: boolean;
	readonly skippedReason: string | null;
	readonly beforeCount: number;
	readonly afterCount: number;
	readonly removedMalformedRecordCount: number;
	readonly duplicateIdentityCount: number;
}

export interface JsonStoreCompactionResult {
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
	readonly integrity: JsonStoreIntegrityReport;
	readonly collections: readonly JsonStoreCollectionCompactionResult[];
}
