/** Values the SQL layer accepts as bind parameters. Booleans are stored as 0/1 and dates as ISO text. */
export type SqlValue = string | number | null;

export type SqlRow = Readonly<Record<string, unknown>>;

export type SqlDialect = 'sqlite' | 'postgresql';

/**
 * Statement-level access to a database. Statements are written once with `?` placeholders and
 * adapters translate them for their engine, so repositories stay dialect-agnostic.
 */
export interface SqlExecutor {
	all(sql: string, params?: readonly SqlValue[]): Promise<readonly SqlRow[]>;
	/** Runs a write statement and returns the number of affected rows. */
	run(sql: string, params?: readonly SqlValue[]): Promise<number>;
	/** Runs a multi-statement script without parameters. Used by migrations. */
	exec(script: string): Promise<void>;
}

/**
 * A database connection pool or handle. Statements issued while a `transaction` callback is running,
 * including from nested async calls, automatically join that transaction, so repositories never need
 * to be handed a transaction object.
 */
export interface SqlDatabase extends SqlExecutor {
	readonly dialect: SqlDialect;
	/** Where the data lives, safe to show in diagnostics (no credentials). */
	readonly location: string;
	/**
	 * Runs `work` atomically. Nested calls join the outer transaction. A rejected callback rolls
	 * everything back.
	 */
	transaction<TResult>(work: () => Promise<TResult>): Promise<TResult>;
	close(): Promise<void>;
}
