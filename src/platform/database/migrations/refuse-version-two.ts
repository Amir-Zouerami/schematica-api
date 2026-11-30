import type { SqlDatabase } from '../sql/sql-database.port';

/** Version 2 kept these under Prisma's capitalised names; no table of this build is called so. */
const versionTwoTables = ['User', 'Project', 'Endpoint'] as const;

/**
 * Nothing is migrated from version 2. Left alone, this build would add its own tables beside the old
 * ones and present an empty installation, which the first person to register would own.
 */
export async function refuseVersionTwoDatabase(database: SqlDatabase): Promise<void> {
	const catalogue =
		database.dialect === 'sqlite'
			? "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (?, ?, ?)"
			: 'SELECT table_name FROM information_schema.tables WHERE table_schema = current_schema() AND table_name IN (?, ?, ?)';
	const found = await database.all(catalogue, versionTwoTables);
	if (found.length < versionTwoTables.length) return;

	throw new Error(
		`${database.location} is a Schematica v2 database, which this version cannot read or migrate. ` +
			'No tables were added or changed. Back it up, then point DATABASE_URL (or --data-dir) at a ' +
			'new database. See "Upgrading from v2" in the README.',
	);
}
