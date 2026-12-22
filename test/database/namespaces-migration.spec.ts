import { afterEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { schemaMigrations } from '@/platform/database/migrations';
import { migrateDatabase } from '@/platform/database/migrations/migrate';
import { RowReader } from '@/platform/database/sql/row-reader';
import { defaultNamespaceId } from '@/shared/domain/default-namespace';

import { databaseEngines } from './engines';

describe.each(databaseEngines)('moving projects into namespaces on $name', (engine) => {
	let database: SqlDatabase;

	afterEach(() => database.close());

	async function projectsBeforeNamespaces(): Promise<void> {
		database = await engine.create();
		await migrateDatabase(
			database,
			schemaMigrations.filter((migration) => migration.version < 8),
		);
		const insert = (id: string, name: string, createdAt: string) =>
			database.run(
				`INSERT INTO projects (id, name, description, lint_policy, created_at, updated_at)
				 VALUES (?, ?, NULL, 'warn', ?, ?)`,
				[id, name, createdAt, createdAt],
			);
		await insert('p1', 'Payments', '2026-01-01T00:00:00.000Z');
		await insert('p2', 'payments', '2026-01-02T00:00:00.000Z');
		await insert('p3', 'Ledger', '2026-01-03T00:00:00.000Z');
		await database.run(
			`INSERT INTO project_memberships (project_id, user_id, role, created_at, updated_at)
			 VALUES ('p1', 'u1', 'owner', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
		);
	}

	it('files every existing project in the default namespace and keeps what hangs off it', async () => {
		await projectsBeforeNamespaces();

		await migrateDatabase(database, schemaMigrations);

		const rows = await database.all('SELECT id, namespace_id FROM projects');
		expect(rows.map((row) => new RowReader(row).text('namespace_id'))).toEqual([
			defaultNamespaceId,
			defaultNamespaceId,
			defaultNamespaceId,
		]);
		expect(await database.all('SELECT user_id FROM project_memberships')).toHaveLength(1);
		const namespaces = await database.all('SELECT name FROM namespaces');
		expect(namespaces.map((row) => new RowReader(row).text('name'))).toEqual(['Default']);
	});

	it('renames only the later of two projects whose names matched', async () => {
		await projectsBeforeNamespaces();

		await migrateDatabase(database, schemaMigrations);

		const rows = await database.all('SELECT name FROM projects ORDER BY created_at');
		expect(rows.map((row) => new RowReader(row).text('name'))).toEqual([
			'Payments',
			'payments (2)',
			'Ledger',
		]);
	});

	it('finds a name that is free when the one it would add is already taken', async () => {
		await projectsBeforeNamespaces();
		// A project that already has the name the second "Payments" would be given.
		await database.run(
			`INSERT INTO projects (id, name, description, lint_policy, created_at, updated_at)
			 VALUES ('p4', 'payments (2)', NULL, 'warn', '2026-01-04T00:00:00.000Z', '2026-01-04T00:00:00.000Z')`,
		);

		await migrateDatabase(database, schemaMigrations);

		const names = (
			await database.all('SELECT name, name_key FROM projects ORDER BY created_at')
		).map((row) => new RowReader(row).text('name'));
		expect(names[0]).toBe('Payments');
		expect(new Set(names.map((name) => name.toLowerCase())).size).toBe(names.length);
		expect(names).toContain('payments (2)');
	});
});
