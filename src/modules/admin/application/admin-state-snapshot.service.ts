import { Inject, Injectable, Optional } from '@nestjs/common';

import { ApplicationError } from '@/shared/application/application-error';

import type {
	LocalStateBackupDetail,
	LocalStateBackupRepository,
	LocalStateBackupSummary,
} from './types/local-state-backup.interface';
import type {
	LocalStateCompactionResult,
	LocalStateIntegrityReport,
	LocalStateMaintenanceRepository,
} from './types/local-state-maintenance.interface';
import type {
	LocalStateRestoreMode,
	LocalStateRestoreResult,
	LocalStateSnapshotValidationResult,
} from './types/local-state-restore.interface';
import type { LocalStateSnapshotRepository } from './types/local-state-snapshot-repository.interface';
import type { LocalStateSnapshot } from './types/local-state-snapshot.interface';

import {
	LOCAL_STATE_BACKUP_REPOSITORY,
	LOCAL_STATE_MAINTENANCE_REPOSITORY,
	LOCAL_STATE_SNAPSHOT_REPOSITORY,
} from './tokens/admin.tokens';

/**
 * Operational state export service. Confirmation stays in the application layer because accidental
 * restore is a business risk independent of whether the backing store is JSON, SQLite, or PostgreSQL.
 */
@Injectable()
export class AdminStateSnapshotService {
	constructor(
		@Inject(LOCAL_STATE_SNAPSHOT_REPOSITORY)
		private readonly snapshots: LocalStateSnapshotRepository,
		@Optional()
		@Inject(LOCAL_STATE_BACKUP_REPOSITORY)
		private readonly backups?: LocalStateBackupRepository,
		@Optional()
		@Inject(LOCAL_STATE_MAINTENANCE_REPOSITORY)
		private readonly maintenance?: LocalStateMaintenanceRepository,
	) {}

	async exportSnapshot(): Promise<LocalStateSnapshot> {
		return this.snapshots.exportSnapshot();
	}

	async validateSnapshot(snapshot: unknown): Promise<LocalStateSnapshotValidationResult> {
		return this.snapshots.validateSnapshot(snapshot);
	}

	async restoreSnapshot(input: {
		readonly snapshot: unknown;
		readonly mode: LocalStateRestoreMode;
		readonly dryRun: boolean;
		readonly confirmation?: string;
	}): Promise<LocalStateRestoreResult> {
		if (!input.dryRun && input.confirmation !== 'RESTORE_LOCAL_STATE') {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Non-dry-run local state restore requires confirmation.',
			);
		}

		return this.snapshots.restoreSnapshot({
			snapshot: input.snapshot,
			mode: input.mode,
			dryRun: input.dryRun,
		});
	}

	async createBackup(): Promise<LocalStateBackupSummary> {
		const snapshot = await this.snapshots.exportSnapshot();
		return this.requireBackups().createBackup(snapshot);
	}

	async listBackups(): Promise<readonly LocalStateBackupSummary[]> {
		return this.requireBackups().listBackups();
	}

	async readBackup(backupId: string): Promise<LocalStateBackupDetail> {
		const backup = await this.requireBackups().readBackup(backupId);
		if (backup === null) {
			throw new ApplicationError('RESOURCE_NOT_FOUND', 'Local state backup was not found.');
		}

		return backup;
	}

	async deleteBackup(backupId: string): Promise<{ readonly deleted: boolean }> {
		return { deleted: await this.requireBackups().deleteBackup(backupId) };
	}

	async restoreBackup(input: {
		readonly backupId: string;
		readonly mode: LocalStateRestoreMode;
		readonly dryRun: boolean;
		readonly confirmation?: string;
	}): Promise<LocalStateRestoreResult> {
		const backup = await this.readBackup(input.backupId);
		if (!backup.summary.checksumVerified) {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Local state backup checksum does not match its snapshot payload.',
			);
		}

		return this.restoreSnapshot({
			snapshot: backup.snapshot,
			mode: input.mode,
			dryRun: input.dryRun,
			...(input.confirmation === undefined ? {} : { confirmation: input.confirmation }),
		});
	}

	async checkIntegrity(): Promise<LocalStateIntegrityReport> {
		return this.requireMaintenance().checkIntegrity();
	}

	async compactState(input: {
		readonly dryRun: boolean;
		readonly collections?: readonly string[];
		readonly confirmation?: string;
	}): Promise<LocalStateCompactionResult> {
		if (!input.dryRun && input.confirmation !== 'COMPACT_LOCAL_STATE') {
			throw new ApplicationError(
				'VALIDATION_FAILED',
				'Non-dry-run local state compaction requires confirmation.',
			);
		}

		return this.requireMaintenance().compact({
			dryRun: input.dryRun,
			...(input.collections === undefined ? {} : { collections: input.collections }),
		});
	}

	private requireBackups(): LocalStateBackupRepository {
		if (this.backups === undefined) {
			throw new ApplicationError(
				'INTERNAL_APPLICATION_ERROR',
				'Local state backup repository is not configured.',
			);
		}

		return this.backups;
	}

	private requireMaintenance(): LocalStateMaintenanceRepository {
		if (this.maintenance === undefined) {
			throw new ApplicationError(
				'INTERNAL_APPLICATION_ERROR',
				'Local state maintenance repository is not configured.',
			);
		}

		return this.maintenance;
	}
}
