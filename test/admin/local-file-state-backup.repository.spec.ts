import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { LocalStateSnapshot } from '@/modules/admin/application/types/local-state-snapshot.interface';
import type { EnvService } from '@/platform/config/env.service';

import { LocalFileStateBackupRepository } from '@/modules/admin/infrastructure/repositories/local-file-state-backup.repository';

const temporaryRoots: string[] = [];

afterEach(() => {
	for (const root of temporaryRoots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

describe('LocalFileStateBackupRepository', () => {
	it('creates, lists, reads, verifies, and deletes local backup files safely', async () => {
		const root = mkdtempSync(join(tmpdir(), 'schematica-backups-'));
		temporaryRoots.push(root);
		const repository = new LocalFileStateBackupRepository({ backupsDir: root } as EnvService);

		const created = await repository.createBackup(createSnapshot());
		const listed = await repository.listBackups();
		const read = await repository.readBackup(created.id);
		const unsafeRead = await repository.readBackup('../unsafe');
		const deleted = await repository.deleteBackup(created.id);
		const listedAfterDelete = await repository.listBackups();

		expect(created.id).toMatch(/^backup-[0-9]{14}-[a-f0-9]{12}$/u);
		expect(created.collectionCount).toBe(1);
		expect(created.recordCount).toBe(1);
		expect(created.checksumVerified).toBe(true);
		expect(listed.map((backup) => backup.id)).toEqual([created.id]);
		expect(read?.summary.checksumVerified).toBe(true);
		expect(read?.snapshot.collections[0]?.records[0]?.id).toBe('project-1');
		expect(unsafeRead).toBeNull();
		expect(deleted).toBe(true);
		expect(listedAfterDelete).toEqual([]);
	});
});

function createSnapshot(): LocalStateSnapshot {
	return {
		version: 1,
		exportedAt: '2026-01-01T00:00:00.000Z',
		collections: [{ name: 'projects', records: [{ id: 'project-1', name: 'Alpha' }] }],
	};
}
