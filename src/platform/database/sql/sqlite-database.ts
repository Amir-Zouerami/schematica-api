import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { SqlDatabase, SqlExecutor, SqlRow, SqlValue } from './sql-database.port';

import { AsyncMutex } from './async-mutex';
import { scopeToTransaction } from './transaction-scope';

/**
 * SQLite through the runtime's built-in driver, so no native addon has to match the Node or Bun ABI.
 * One connection serves the process; statements and transactions are serialized through a mutex so a
 * transaction opened by one request is never interleaved with another request's statements.
 */
export class SqliteDatabase implements SqlDatabase {
	readonly dialect = 'sqlite' as const;

	private readonly mutex = new AsyncMutex();
	private readonly ambientTransaction = new AsyncLocalStorage<SqlExecutor>();
	private readonly connection: DatabaseSync;

	constructor(readonly location: string) {
		if (location !== ':memory:') mkdirSync(dirname(location), { recursive: true });
		this.connection = new DatabaseSync(location);
		this.connection.exec(
			'PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;',
		);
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

	transaction<TResult>(work: () => Promise<TResult>): Promise<TResult> {
		if (this.ambientTransaction.getStore() !== undefined) return work();

		return this.mutex.run(async () => {
			this.connection.exec('BEGIN IMMEDIATE');
			const scope = scopeToTransaction(this.directExecutor());
			try {
				const result = await this.ambientTransaction.run(scope.executor, work);
				this.connection.exec('COMMIT');
				return result;
			} catch (error) {
				// Some failures end the transaction themselves; rolling back again would hide them.
				if (this.connection.isTransaction) this.connection.exec('ROLLBACK');
				throw error;
			} finally {
				scope.end();
			}
		});
	}

	close(): Promise<void> {
		return this.mutex.run(() => {
			this.connection.close();
			return Promise.resolve();
		});
	}

	/** Inside a transaction, statements run directly; otherwise each waits its turn on the mutex. */
	private executor(): SqlExecutor {
		return this.ambientTransaction.getStore() ?? this.serializedExecutor();
	}

	private serializedExecutor(): SqlExecutor {
		const direct = this.directExecutor();
		return {
			all: (sql, params) => this.mutex.run(() => direct.all(sql, params)),
			run: (sql, params) => this.mutex.run(() => direct.run(sql, params)),
			exec: (script) => this.mutex.run(() => direct.exec(script)),
		};
	}

	private directExecutor(): SqlExecutor {
		return {
			all: (sql, params = []) =>
				Promise.resolve(this.connection.prepare(sql).all(...params) as readonly SqlRow[]),
			run: (sql, params = []) =>
				Promise.resolve(Number(this.connection.prepare(sql).run(...params).changes)),
			exec: (script) => {
				this.connection.exec(script);
				return Promise.resolve();
			},
		};
	}
}
