import type { DatabaseProvider } from '@/platform/config/env.schema';

export type LocalStateIntegrityIssueCode =
	| 'INVALID_JSON'
	| 'INVALID_RECORD'
	| 'DATABASE_INTEGRITY'
	| 'FOREIGN_KEY_VIOLATION';

export interface LocalStateIntegrityIssue {
	readonly code: LocalStateIntegrityIssueCode;
	readonly message: string;
	readonly collectionName: string | null;
	/** Primary key of the affected row, joined with `:` for composite keys. */
	readonly recordKey: string | null;
}

export interface LocalStateCollectionIntegrity {
	readonly name: string;
	readonly valid: boolean;
	readonly itemCount: number;
	readonly malformedRecordCount: number;
	readonly sizeBytes: number;
	readonly issues: readonly LocalStateIntegrityIssue[];
}

export interface LocalStateIntegrityReport {
	readonly checkedAt: string;
	readonly provider: DatabaseProvider;
	readonly location: string;
	readonly schemaVersion: number;
	readonly schemaMigrationCount: number;
	readonly valid: boolean;
	readonly collectionCount: number;
	readonly recordCount: number;
	readonly issueCount: number;
	readonly collections: readonly LocalStateCollectionIntegrity[];
	readonly issues: readonly LocalStateIntegrityIssue[];
}

export interface LocalStateCompactionCommand {
	readonly dryRun: boolean;
	readonly collections?: readonly string[];
}

export interface LocalStateCollectionCompactionResult {
	readonly name: string;
	readonly compacted: boolean;
	readonly skippedReason: string | null;
	readonly beforeCount: number;
	readonly afterCount: number;
	readonly removedMalformedRecordCount: number;
}

export interface LocalStateCompactionResult {
	readonly compactedAt: string;
	readonly provider: DatabaseProvider;
	readonly location: string;
	readonly dryRun: boolean;
	readonly collectionCount: number;
	readonly compactedCollectionCount: number;
	readonly skippedCollectionCount: number;
	readonly beforeRecordCount: number;
	readonly afterRecordCount: number;
	readonly removedMalformedRecordCount: number;
	readonly integrity: LocalStateIntegrityReport;
	readonly collections: readonly LocalStateCollectionCompactionResult[];
}

/** Maintenance operations on the persisted state, kept behind a port so use cases stay storage-agnostic. */
export interface LocalStateMaintenanceRepository {
	checkIntegrity(): Promise<LocalStateIntegrityReport>;
	compact(command: LocalStateCompactionCommand): Promise<LocalStateCompactionResult>;
}
