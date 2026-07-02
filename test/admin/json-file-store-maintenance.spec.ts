import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { JsonFileStoreService } from '@/platform/persistence/json-file-store.service';
import type { EnvService } from '@/platform/config/env.service';

const temporaryRoots: string[] = [];

afterEach(() => {
	for (const root of temporaryRoots.splice(0)) {
		rmSync(root, { recursive: true, force: true });
	}
});

describe('JsonFileStoreService maintenance', () => {
	it('reports malformed records, duplicate identities, and orphan temporary files', async () => {
		const root = createRoot();
		const service = new JsonFileStoreService({ localStateDir: root } as EnvService);
		await service.onModuleInit();
		writeFileSync(
			join(root, 'projects.json'),
			JSON.stringify({
				version: 1,
				updatedAt: '2026-01-01T00:00:00.000Z',
				records: [{ id: 'project-1' }, 'bad-record', { id: 'project-1' }],
			}),
		);
		writeFileSync(join(root, 'projects.json.123.tmp'), '{}');

		const integrity = await service.checkIntegrity();

		expect(integrity.valid).toBe(false);
		expect(integrity.temporaryFileCount).toBe(1);
		expect(integrity.issues.map((issue) => issue.code).sort()).toEqual([
			'DUPLICATE_RECORD_IDENTITY',
			'INVALID_RECORD',
			'ORPHAN_TEMPORARY_FILE',
		]);
		const projects = integrity.collections.find((collection) => collection.name === 'projects');
		expect(projects?.itemCount).toBe(2);
		expect(projects?.malformedRecordCount).toBe(1);
		expect(projects?.duplicateIdentityCount).toBe(1);
	});

	it('compacts selected parseable collections and drops malformed records only after dry-run', async () => {
		const root = createRoot();
		const service = new JsonFileStoreService({ localStateDir: root } as EnvService);
		await service.onModuleInit();
		writeFileSync(
			join(root, 'projects.json'),
			JSON.stringify({
				version: 1,
				updatedAt: '2026-01-01T00:00:00.000Z',
				records: [{ id: 'project-1' }, 'bad-record'],
			}),
		);

		const dryRun = await service.compact({ dryRun: true, collections: ['projects'] });
		const before = JSON.parse(readFileSync(join(root, 'projects.json'), 'utf8')) as {
			readonly records: readonly unknown[];
		};
		const compacted = await service.compact({ dryRun: false, collections: ['projects'] });
		const after = JSON.parse(readFileSync(join(root, 'projects.json'), 'utf8')) as {
			readonly records: readonly unknown[];
		};

		expect(dryRun.removedMalformedRecordCount).toBe(1);
		expect(before.records).toHaveLength(2);
		expect(compacted.removedMalformedRecordCount).toBe(1);
		expect(after.records).toEqual([{ id: 'project-1' }]);
	});
});

function createRoot(): string {
	const root = mkdtempSync(join(tmpdir(), 'schematica-state-maintenance-'));
	temporaryRoots.push(root);
	mkdirSync(root, { recursive: true });
	return root;
}
