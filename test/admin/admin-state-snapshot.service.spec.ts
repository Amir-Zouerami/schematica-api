import { describe, expect, it } from 'vitest';

import { AdminStateSnapshotService } from '@/modules/admin/application/admin-state-snapshot.service';
import type {
	LocalStateRestoreCommand,
	LocalStateRestoreResult,
	LocalStateSnapshotValidationResult,
} from '@/modules/admin/application/types/local-state-restore.interface';
import type {
	LocalStateBackupDetail,
	LocalStateBackupRepository,
	LocalStateBackupSummary,
} from '@/modules/admin/application/types/local-state-backup.interface';
import type {
	LocalStateCompactionCommand,
	LocalStateCompactionResult,
	LocalStateIntegrityReport,
	LocalStateMaintenanceRepository,
} from '@/modules/admin/application/types/local-state-maintenance.interface';
import type { LocalStateSnapshotRepository } from '@/modules/admin/application/types/local-state-snapshot-repository.interface';
import type { LocalStateSnapshot } from '@/modules/admin/application/types/local-state-snapshot.interface';

/** Admin restore confirmation is tested at the application boundary, not in the JSON adapter. */
describe('AdminStateSnapshotService', () => {
	it('allows dry-run restores without destructive confirmation', async () => {
		const repository = new FakeLocalStateSnapshotRepository();
		const service = new AdminStateSnapshotService(repository);

		const result = await service.restoreSnapshot({
			snapshot: { collections: [] },
			mode: 'merge',
			dryRun: true,
		});

		expect(result.dryRun).toBe(true);
		expect(repository.lastRestoreCommand).toEqual({
			snapshot: { collections: [] },
			mode: 'merge',
			dryRun: true,
		});
	});

	it('blocks real restores until the operator sends the exact confirmation phrase', async () => {
		const repository = new FakeLocalStateSnapshotRepository();
		const service = new AdminStateSnapshotService(repository);

		await expect(
			service.restoreSnapshot({ snapshot: {}, mode: 'replace', dryRun: false }),
		).rejects.toMatchObject({
			code: 'VALIDATION_FAILED',
		});

		expect(repository.lastRestoreCommand).toBeNull();
	});

	it('delegates confirmed real restores to the repository port', async () => {
		const repository = new FakeLocalStateSnapshotRepository();
		const service = new AdminStateSnapshotService(repository);

		const result = await service.restoreSnapshot({
			snapshot: { version: 1 },
			mode: 'replace',
			dryRun: false,
			confirmation: 'RESTORE_LOCAL_STATE',
		});

		expect(result.mode).toBe('replace');
		expect(result.dryRun).toBe(false);
		expect(repository.lastRestoreCommand).toEqual({
			snapshot: { version: 1 },
			mode: 'replace',
			dryRun: false,
		});
	});

	it('creates, reads, lists, deletes, and dry-run restores durable backups', async () => {
		const snapshotRepository = new FakeLocalStateSnapshotRepository();
		const backupRepository = new FakeLocalStateBackupRepository();
		const service = new AdminStateSnapshotService(snapshotRepository, backupRepository);

		const created = await service.createBackup();
		const listed = await service.listBackups();
		const read = await service.readBackup(created.id);
		const restored = await service.restoreBackup({
			backupId: created.id,
			mode: 'merge',
			dryRun: true,
		});
		const deleted = await service.deleteBackup(created.id);

		expect(created.recordCount).toBe(1);
		expect(listed.map((backup) => backup.id)).toEqual([created.id]);
		expect(read.snapshot.collections[0]?.name).toBe('projects');
		expect(restored.dryRun).toBe(true);
		expect(snapshotRepository.lastRestoreCommand?.snapshot).toEqual(read.snapshot);
		expect(deleted.deleted).toBe(true);
	});

	it('checks integrity and blocks real compaction without the exact confirmation phrase', async () => {
		const snapshotRepository = new FakeLocalStateSnapshotRepository();
		const maintenanceRepository = new FakeLocalStateMaintenanceRepository();
		const service = new AdminStateSnapshotService(
			snapshotRepository,
			undefined,
			maintenanceRepository,
		);

		const integrity = await service.checkIntegrity();
		await expect(
			service.compactState({ dryRun: false, collections: ['projects'] }),
		).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
		const dryRun = await service.compactState({ dryRun: true, collections: ['projects'] });
		const compacted = await service.compactState({
			dryRun: false,
			collections: ['projects'],
			confirmation: 'COMPACT_LOCAL_STATE',
		});

		expect(integrity.valid).toBe(true);
		expect(dryRun.dryRun).toBe(true);
		expect(compacted.dryRun).toBe(false);
		expect(maintenanceRepository.lastCompactionCommand).toEqual({
			dryRun: false,
			collections: ['projects'],
		});
	});
});

class FakeLocalStateSnapshotRepository implements LocalStateSnapshotRepository {
	lastRestoreCommand: LocalStateRestoreCommand | null = null;

	async exportSnapshot(): Promise<LocalStateSnapshot> {
		return {
			version: 1,
			exportedAt: '2026-01-01T00:00:00.000Z',
			collections: [{ name: 'projects', records: [{ id: 'project-1' }] }],
		};
	}

	async validateSnapshot(): Promise<LocalStateSnapshotValidationResult> {
		return buildValidationResult();
	}

	async restoreSnapshot(command: LocalStateRestoreCommand): Promise<LocalStateRestoreResult> {
		this.lastRestoreCommand = command;
		return {
			...buildValidationResult(),
			mode: command.mode,
			dryRun: command.dryRun,
			restoredAt: '2026-01-01T00:00:00.000Z',
		};
	}
}

class FakeLocalStateBackupRepository implements LocalStateBackupRepository {
	private backup: LocalStateBackupDetail | null = null;

	async createBackup(snapshot: LocalStateSnapshot): Promise<LocalStateBackupSummary> {
		const summary: LocalStateBackupSummary = {
			id: 'backup-20260101000000-abcdef123456',
			fileName: 'backup-20260101000000-abcdef123456.json',
			createdAt: '2026-01-01T00:01:00.000Z',
			snapshotExportedAt: snapshot.exportedAt,
			version: 1,
			collectionCount: snapshot.collections.length,
			recordCount: snapshot.collections.reduce(
				(total, collection) => total + collection.records.length,
				0,
			),
			sizeBytes: 100,
			checksumSha256: 'abcdef123456',
			checksumVerified: true,
		};
		this.backup = { summary, snapshot };
		return summary;
	}

	async listBackups(): Promise<readonly LocalStateBackupSummary[]> {
		return this.backup === null ? [] : [this.backup.summary];
	}

	async readBackup(backupId: string): Promise<LocalStateBackupDetail | null> {
		return this.backup?.summary.id === backupId ? this.backup : null;
	}

	async deleteBackup(backupId: string): Promise<boolean> {
		if (this.backup?.summary.id !== backupId) return false;
		this.backup = null;
		return true;
	}
}

function buildValidationResult(): LocalStateSnapshotValidationResult {
	return {
		valid: true,
		version: 1,
		exportedAt: '2026-01-01T00:00:00.000Z',
		collectionCount: 0,
		recordCount: 0,
		collections: [],
		issues: [],
	};
}

class FakeLocalStateMaintenanceRepository implements LocalStateMaintenanceRepository {
	lastCompactionCommand: LocalStateCompactionCommand | null = null;

	async checkIntegrity(): Promise<LocalStateIntegrityReport> {
		return buildIntegrityReport();
	}

	async compact(command: LocalStateCompactionCommand): Promise<LocalStateCompactionResult> {
		this.lastCompactionCommand = command;
		return {
			compactedAt: '2026-01-01T00:00:00.000Z',
			provider: 'local-json-files',
			rootDir: '/tmp/schematica',
			dryRun: command.dryRun,
			collectionCount: 1,
			compactedCollectionCount: 1,
			skippedCollectionCount: 0,
			beforeRecordCount: 1,
			afterRecordCount: 1,
			removedMalformedRecordCount: 0,
			duplicateIdentityCount: 0,
			integrity: buildIntegrityReport(),
			collections: [
				{
					name: 'projects',
					exists: true,
					compacted: true,
					skippedReason: null,
					beforeCount: 1,
					afterCount: 1,
					removedMalformedRecordCount: 0,
					duplicateIdentityCount: 0,
				},
			],
		};
	}
}

function buildIntegrityReport(): LocalStateIntegrityReport {
	return {
		checkedAt: '2026-01-01T00:00:00.000Z',
		provider: 'local-json-files',
		rootDir: '/tmp/schematica',
		valid: true,
		collectionCount: 1,
		existingCollectionCount: 1,
		recordCount: 1,
		issueCount: 0,
		temporaryFileCount: 0,
		collections: [
			{
				name: 'projects',
				exists: true,
				valid: true,
				itemCount: 1,
				malformedRecordCount: 0,
				duplicateIdentityCount: 0,
				sizeBytes: 100,
				updatedAt: '2026-01-01T00:00:00.000Z',
				issues: [],
			},
		],
		issues: [],
	};
}
