import type { SqlExecutor } from './sql-database.port';

/**
 * The statements of one transaction. Once it has ended they are refused: work that was not awaited
 * would otherwise run outside the transaction, possibly on a connection someone else now holds.
 */
export function scopeToTransaction(inner: SqlExecutor): {
	readonly executor: SqlExecutor;
	end(): void;
} {
	let ended = false;
	const whileOpen = <TResult>(statement: () => Promise<TResult>): Promise<TResult> =>
		ended ? Promise.reject(new Error('The transaction has already ended.')) : statement();

	return {
		executor: {
			all: (sql, params) => whileOpen(() => inner.all(sql, params)),
			run: (sql, params) => whileOpen(() => inner.run(sql, params)),
			exec: (script) => whileOpen(() => inner.exec(script)),
		},
		end: () => {
			ended = true;
		},
	};
}
