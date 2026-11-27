import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { DatabaseProvider, DatabaseSslMode } from '@/platform/config/env.schema';

import type { SqlDatabase } from './sql-database.port';

import { redactDatabaseUrl } from '../database-url-redactor';
import { PostgresDatabase } from './postgres-database';
import { SqliteDatabase } from './sqlite-database';

export interface SqlDatabaseOptions {
	readonly provider: DatabaseProvider;
	readonly url: string;
	/** Base directory for relative SQLite file paths. */
	readonly workingDirectory: string;
	readonly postgres: {
		readonly poolMax: number;
		readonly connectionTimeoutMs: number;
		readonly idleTimeoutMs: number;
		readonly sslMode: DatabaseSslMode;
	};
}

export function createSqlDatabase(options: SqlDatabaseOptions): SqlDatabase {
	if (options.provider === 'sqlite') {
		return new SqliteDatabase(resolveSqlitePath(options.url, options.workingDirectory));
	}

	return new PostgresDatabase({
		connectionString: options.url,
		location: redactDatabaseUrl(options.url) ?? 'postgresql',
		poolMax: options.postgres.poolMax,
		connectionTimeoutMs: options.postgres.connectionTimeoutMs,
		idleTimeoutMs: options.postgres.idleTimeoutMs,
		ssl: toSslConfig(options.postgres.sslMode),
	});
}

export function resolveSqlitePath(databaseUrl: string, workingDirectory: string): string {
	if (databaseUrl === ':memory:' || databaseUrl === 'file::memory:') return ':memory:';
	if (!databaseUrl.startsWith('file:')) return resolve(workingDirectory, databaseUrl);

	const path = databaseUrl.slice('file:'.length);
	return path.startsWith('//') ? fileURLToPath(databaseUrl) : resolve(workingDirectory, path);
}

function toSslConfig(sslMode: DatabaseSslMode): false | { readonly rejectUnauthorized: boolean } {
	if (sslMode === 'disable') return false;
	return { rejectUnauthorized: sslMode === 'require' };
}
