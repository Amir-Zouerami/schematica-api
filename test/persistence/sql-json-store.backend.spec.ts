import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { createSqlJsonStoreBackend } from '@/platform/persistence/sql/sql-json-store.backend';
import { parseJsonStoreCollectionKey } from '@/platform/persistence/types/json-store-collection-key.type';

describe('SQL JSON collection store', () => {
	it('persists and replaces SQLite collection records with metadata', async () => {
		const tempDir = await mkdtemp(join(tmpdir(), 'schematica-sql-store-'));
		const backend = await createSqlJsonStoreBackend({
			provider: 'sqlite',
			databaseUrl: 'file:./schematica.sqlite',
			workingDirectory: tempDir,
			postgresql: defaultPostgresOptions,
		});
		const collection = parseJsonStoreCollectionKey('projects');

		try {
			await expect(backend.getSchemaInfo()).resolves.toEqual(
				expect.objectContaining({
					version: 1,
					migrationCount: 0,
				}),
			);

			await backend.replaceCollection(collection, [
				{ id: 'project-1', name: 'نمونه API' },
				{ id: 'project-2', name: 'Example API' },
			]);
			await backend.replaceCollection(collection, [{ id: 'project-3', name: 'Replaced' }]);

			await expect(backend.readCollection(collection)).resolves.toEqual([
				{ id: 'project-3', name: 'Replaced' },
			]);
			const metadata = await backend.listCollectionMetadata([collection]);
			expect(metadata).toEqual([
				expect.objectContaining({
					name: collection,
					exists: true,
					itemCount: 1,
				}),
			]);
		} finally {
			await backend.close();
			await rm(tempDir, { recursive: true, force: true });
		}
	});

	it('replaces multiple SQLite collections in one transaction', async () => {
		const tempDir = await mkdtemp(join(tmpdir(), 'schematica-sql-store-'));
		const backend = await createSqlJsonStoreBackend({
			provider: 'sqlite',
			databaseUrl: 'file:./schematica.sqlite',
			workingDirectory: tempDir,
			postgresql: defaultPostgresOptions,
		});
		const projects = parseJsonStoreCollectionKey('projects');
		const apiDocuments = parseJsonStoreCollectionKey('api-documents');

		try {
			await backend.replaceCollection(projects, [{ id: 'stable-project' }]);
			const circularRecord: Record<string, unknown> = { id: 'broken-document' };
			circularRecord.self = circularRecord;

			await expect(
				backend.replaceCollections([
					{ key: projects, records: [{ id: 'changed-project' }] },
					{ key: apiDocuments, records: [circularRecord] },
				]),
			).rejects.toThrow();

			await expect(backend.readCollection(projects)).resolves.toEqual([
				{ id: 'stable-project' },
			]);
			await expect(backend.readCollection(apiDocuments)).resolves.toEqual([]);
		} finally {
			await backend.close();
			await rm(tempDir, { recursive: true, force: true });
		}
	});
});

const defaultPostgresOptions = {
	poolMax: 10,
	connectionTimeoutMs: 5_000,
	idleTimeoutMs: 10_000,
	sslMode: 'disable' as const,
};
