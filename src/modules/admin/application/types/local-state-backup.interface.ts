import type { LocalStateSnapshot } from './local-state-snapshot.interface';

export interface LocalStateBackupSummary {
	readonly id: string;
	readonly fileName: string;
	readonly createdAt: string;
	readonly snapshotExportedAt: string;
	readonly version: 1;
	readonly collectionCount: number;
	readonly recordCount: number;
	readonly sizeBytes: number;
	readonly checksumSha256: string;
	readonly checksumVerified: boolean;
}

export interface LocalStateBackupDetail {
	readonly summary: LocalStateBackupSummary;
	readonly snapshot: LocalStateSnapshot;
}

export interface LocalStateBackupRepository {
	createBackup(snapshot: LocalStateSnapshot): Promise<LocalStateBackupSummary>;
	listBackups(): Promise<readonly LocalStateBackupSummary[]>;
	readBackup(backupId: string): Promise<LocalStateBackupDetail | null>;
	deleteBackup(backupId: string): Promise<boolean>;
}
