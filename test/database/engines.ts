import { randomBytes } from 'node:crypto';
import { Client } from 'pg';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { schemaMigrations } from '@/platform/database/migrations';
import { migrateDatabase } from '@/platform/database/migrations/migrate';
import { PostgresDatabase } from '@/platform/database/sql/postgres-database';
import { SqliteDatabase } from '@/platform/database/sql/sqlite-database';

export interface DatabaseEngine {
	readonly name: string;
	/** A new, empty database that no other test shares. */
	create(): Promise<SqlDatabase>;
}

/**
 * Set TEST_POSTGRES_URL to a server the tests may create databases on, for example
 * `postgres://postgres:secret@127.0.0.1:55432/postgres`, to run every repository test on PostgreSQL too.
 */
const postgresAdminUrl = process.env.TEST_POSTGRES_URL;

export const sqliteEngine: DatabaseEngine = {
	name: 'SQLite',
	create: () => Promise.resolve(new SqliteDatabase(':memory:')),
};

export const postgresEngine: DatabaseEngine | null =
	postgresAdminUrl === undefined
		? null
		: { name: 'PostgreSQL', create: () => createIsolatedPostgresDatabase(postgresAdminUrl) };

export const databaseEngines: readonly DatabaseEngine[] =
	postgresEngine === null ? [sqliteEngine] : [sqliteEngine, postgresEngine];

/** Creates an engine database with the full shipped schema applied. */
export async function createMigratedDatabase(engine: DatabaseEngine): Promise<SqlDatabase> {
	const database = await engine.create();
	await migrateDatabase(database, schemaMigrations);
	return database;
}

async function createIsolatedPostgresDatabase(adminUrl: string): Promise<PostgresDatabase> {
	const name = `schematica_test_${randomBytes(6).toString('hex')}`;
	await runAsAdmin(adminUrl, `CREATE DATABASE ${name}`);

	const url = new URL(adminUrl);
	url.pathname = `/${name}`;
	return new DisposablePostgresDatabase(
		{
			connectionString: url.toString(),
			location: name,
			poolMax: 5,
			connectionTimeoutMs: 5_000,
			idleTimeoutMs: 1_000,
			ssl: false,
		},
		() => runAsAdmin(adminUrl, `DROP DATABASE ${name} WITH (FORCE)`),
	);
}

/** Drops its database on close, so repeated test runs do not fill the server's disk. */
class DisposablePostgresDatabase extends PostgresDatabase {
	constructor(
		options: ConstructorParameters<typeof PostgresDatabase>[0],
		private readonly drop: () => Promise<void>,
	) {
		super(options);
	}

	override async close(): Promise<void> {
		await super.close();
		await this.drop();
	}
}

async function runAsAdmin(adminUrl: string, statement: string): Promise<void> {
	const admin = new Client({ connectionString: adminUrl });
	await admin.connect();
	try {
		await admin.query(statement);
	} finally {
		await admin.end();
	}
}
