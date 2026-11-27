import type { PoolClient, PoolConfig } from 'pg';

import { AsyncLocalStorage } from 'node:async_hooks';
import { Pool } from 'pg';

import type { SqlDatabase, SqlExecutor, SqlRow, SqlValue } from './sql-database.port';

import { toNumberedPlaceholders } from './postgres-placeholders';

export interface PostgresDatabaseOptions {
	readonly connectionString: string;
	/** A credential-free description of the target, used for diagnostics. */
	readonly location: string;
	readonly poolMax: number;
	readonly connectionTimeoutMs: number;
	readonly idleTimeoutMs: number;
	readonly ssl: PoolConfig['ssl'];
}

/**
 * Write transactions are serialized with one advisory lock, which gives PostgreSQL the same single
 * writer behaviour as SQLite. Use cases read, decide, then write (revision counters, optimistic
 * concurrency), and under the default isolation level two of them could both read the same state and
 * overwrite each other. Reads outside transactions stay fully concurrent.
 */
const writeTransactionLockKey = 727_274;

/**
 * PostgreSQL through a connection pool. A transaction pins one client for its whole duration; every
 * statement issued inside the callback is routed to it through the ambient transaction store.
 */
export class PostgresDatabase implements SqlDatabase {
	readonly dialect = 'postgresql' as const;
	readonly location: string;

	private readonly pool: Pool;
	private readonly ambientTransaction = new AsyncLocalStorage<SqlExecutor>();

	constructor(options: PostgresDatabaseOptions) {
		this.location = options.location;
		this.pool = new Pool({
			connectionString: options.connectionString,
			max: options.poolMax,
			connectionTimeoutMillis: options.connectionTimeoutMs,
			idleTimeoutMillis: options.idleTimeoutMs,
			ssl: options.ssl,
		});
	}

	all(sql: string, params: readonly SqlValue[] = []): Promise<readonly SqlRow[]> {
		return this.executor().all(sql, params);
	}

	run(sql: string, params: readonly SqlValue[] = []): Promise<number> {
		return this.executor().run(sql, params);
	}

	exec(script: string): Promise<void> {
		return this.executor().exec(script);
	}

	async transaction<TResult>(work: () => Promise<TResult>): Promise<TResult> {
		if (this.ambientTransaction.getStore() !== undefined) return work();

		const client = await this.pool.connect();
		try {
			await client.query('BEGIN');
			await client.query('SELECT pg_advisory_xact_lock($1)', [writeTransactionLockKey]);
			const result = await this.ambientTransaction.run(clientExecutor(client), work);
			await client.query('COMMIT');
			return result;
		} catch (error) {
			await client.query('ROLLBACK').catch(() => undefined);
			throw error;
		} finally {
			client.release();
		}
	}

	async close(): Promise<void> {
		await this.pool.end();
	}

	private executor(): SqlExecutor {
		return this.ambientTransaction.getStore() ?? clientExecutor(this.pool);
	}
}

function clientExecutor(target: Pool | PoolClient): SqlExecutor {
	return {
		all: async (sql, params = []) =>
			(await target.query<SqlRow>(toNumberedPlaceholders(sql), [...params])).rows,
		run: async (sql, params = []) =>
			(await target.query(toNumberedPlaceholders(sql), [...params])).rowCount ?? 0,
		exec: async (script) => {
			await target.query(script);
		},
	};
}
