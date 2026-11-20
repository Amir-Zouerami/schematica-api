import type { SqlExecutor, SqlValue } from './sql-database.port';

export interface UpsertTarget {
	readonly table: string;
	/** Columns that identify a row; a conflict on them updates the row in place. */
	readonly key: readonly string[];
}

/**
 * Inserts a row or updates it when its key already exists. Column names come from repository code,
 * never from user input, so they are interpolated; every value is bound as a parameter.
 */
export async function upsertRow(
	executor: SqlExecutor,
	target: UpsertTarget,
	values: Readonly<Record<string, SqlValue>>,
): Promise<void> {
	const columns = Object.keys(values);
	const updatable = columns.filter((column) => !target.key.includes(column));
	const conflictAction =
		updatable.length === 0
			? 'DO NOTHING'
			: `DO UPDATE SET ${updatable.map((column) => `${column} = excluded.${column}`).join(', ')}`;

	await executor.run(
		`INSERT INTO ${target.table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ` +
			`ON CONFLICT (${target.key.join(', ')}) ${conflictAction}`,
		columns.map((column) => values[column] ?? null),
	);
}

/** Inserts a row unless one with the same key exists. Returns whether a row was inserted. */
export async function insertRowIfAbsent(
	executor: SqlExecutor,
	target: UpsertTarget,
	values: Readonly<Record<string, SqlValue>>,
): Promise<boolean> {
	const columns = Object.keys(values);
	const inserted = await executor.run(
		`INSERT INTO ${target.table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')}) ` +
			`ON CONFLICT (${target.key.join(', ')}) DO NOTHING`,
		columns.map((column) => values[column] ?? null),
	);
	return inserted > 0;
}
