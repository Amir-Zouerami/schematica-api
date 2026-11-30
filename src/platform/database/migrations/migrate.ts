import type { SqlDatabase } from '../sql/sql-database.port';
import type { Migration } from './migration';

import { RowReader } from '../sql/row-reader';
import { refuseVersionTwoDatabase } from './refuse-version-two';

export interface MigrationResult {
	readonly currentVersion: number;
	readonly appliedVersions: readonly number[];
}

/**
 * Applies pending migrations in order, each inside its own transaction. Transactions are serialized
 * across instances, so servers starting together migrate one at a time. A database that is ahead of
 * this build is refused rather than guessed at, since an older binary could corrupt a newer schema.
 */
export async function migrateDatabase(
	database: SqlDatabase,
	migrations: readonly Migration[],
): Promise<MigrationResult> {
	await refuseVersionTwoDatabase(database);

	// In a transaction too: `IF NOT EXISTS` alone still fails when two servers create it at once.
	await database.transaction(() =>
		database.exec(`
			CREATE TABLE IF NOT EXISTS schema_migrations (
				version INTEGER PRIMARY KEY,
				name TEXT NOT NULL,
				applied_at TEXT NOT NULL
			)
		`),
	);

	const ordered = [...migrations].sort((left, right) => left.version - right.version);
	const knownVersions = new Set(ordered.map((migration) => migration.version));
	const appliedVersions: number[] = [];

	for (const migration of ordered) {
		const applied = await database.transaction(async () => {
			if (await isApplied(database, migration.version)) return false;

			await database.exec(migration.script);
			await database.run(
				'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)',
				[migration.version, migration.name, new Date().toISOString()],
			);
			return true;
		});
		if (applied) appliedVersions.push(migration.version);
	}

	const databaseVersions = await readAppliedVersions(database);
	const unknownVersion = databaseVersions.find((version) => !knownVersions.has(version));
	if (unknownVersion !== undefined) {
		throw new Error(
			`The database is at schema version ${String(unknownVersion)}, which this build does not know. ` +
				'Upgrade Schematica instead of running an older version against this database.',
		);
	}

	return { currentVersion: Math.max(0, ...databaseVersions), appliedVersions };
}

async function isApplied(database: SqlDatabase, version: number): Promise<boolean> {
	const rows = await database.all('SELECT version FROM schema_migrations WHERE version = ?', [
		version,
	]);
	return rows.length > 0;
}

async function readAppliedVersions(database: SqlDatabase): Promise<readonly number[]> {
	const rows = await database.all('SELECT version FROM schema_migrations');
	return rows.map((row) => new RowReader(row).integer('version'));
}
