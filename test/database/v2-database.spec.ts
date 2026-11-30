import { afterEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { schemaMigrations } from '@/platform/database/migrations';
import { migrateDatabase } from '@/platform/database/migrations/migrate';

import { databaseEngines } from './engines';

const hasTable = async (database: SqlDatabase, name: string) => {
	const sql =
		database.dialect === 'sqlite'
			? "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?"
			: 'SELECT table_name FROM information_schema.tables WHERE table_name = ?';
	return (await database.all(sql, [name])).length > 0;
};

describe.each(databaseEngines)('a version 2 database on $name', (engine) => {
	let database: SqlDatabase;

	afterEach(() => database.close());

	/** Tables named as version 2 named them, with one account in it. */
	async function versionTwo(tables: readonly string[]) {
		database = await engine.create();
		for (const table of tables) await database.exec(`CREATE TABLE "${table}" (id TEXT)`);
		await database.run(`INSERT INTO "User" (id) VALUES (?)`, ['u1']);
	}

	// Adding the new tables beside the old ones would look like an empty installation, which the
	// first stranger to register would own.
	it('is refused before anything is written to it', async () => {
		await versionTwo(['User', 'Project', 'Endpoint']);

		await expect(migrateDatabase(database, schemaMigrations)).rejects.toThrow(
			/Schematica v2 database.*Upgrading from v2/su,
		);
		expect(await hasTable(database, 'schema_migrations')).toBe(false);
		expect(await hasTable(database, 'auth_users')).toBe(false);
		expect(await database.all(`SELECT id FROM "User"`)).toHaveLength(1);
	});

	it('is not confused with a database that merely has a User table', async () => {
		await versionTwo(['User']);

		await expect(migrateDatabase(database, schemaMigrations)).resolves.toMatchObject({
			appliedVersions: schemaMigrations.map((migration) => migration.version),
		});
	});
});
