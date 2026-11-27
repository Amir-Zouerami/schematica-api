import type { SqlDatabase, SqlExecutor, SqlRow, SqlValue } from '../sql/sql-database.port';
import type { StateColumn, StateTable } from './state-tables';

import { readCount } from '../sql/row-reader';

export type StateRecord = Readonly<Record<string, SqlValue>>;

/** Page size for scans that walk a whole table, e.g. integrity checks and backups. */
export const stateScanPageSize = 200;

export async function countStateRows(executor: SqlExecutor, table: StateTable): Promise<number> {
	return readCount(await executor.all(`SELECT COUNT(*) AS total FROM ${table.name}`));
}

/** Approximate bytes of text held by a table, for capacity diagnostics. */
export async function measureStateTableBytes(
	database: SqlDatabase,
	table: StateTable,
): Promise<number> {
	const byteLength = (column: string): string =>
		database.dialect === 'sqlite'
			? `LENGTH(CAST(${column} AS BLOB))`
			: `OCTET_LENGTH(${column})`;
	const lengths = table.columns
		.filter((column) => column.kind === 'text')
		.map((column) => `COALESCE(${byteLength(column.name)}, 0)`);

	return readCount(
		await database.all(
			`SELECT COALESCE(SUM(${lengths.join(' + ')}), 0) AS total FROM ${table.name}`,
		),
	);
}

/** Reads one page of a table in primary-key order, as plain records keyed by column name. */
export async function readStatePage(
	executor: SqlExecutor,
	table: StateTable,
	offset: number,
	limit: number = stateScanPageSize,
): Promise<readonly StateRecord[]> {
	const rows = await executor.all(
		`SELECT ${table.columns.map((column) => column.name).join(', ')} FROM ${table.name} ORDER BY ${table.primaryKey.join(', ')} LIMIT ? OFFSET ?`,
		[limit, offset],
	);
	return rows.map((row) => toStateRecord(table, row));
}

/** Calls `visit` for every row of the table, one page at a time so memory stays bounded. */
export async function forEachStateRecord(
	executor: SqlExecutor,
	table: StateTable,
	visit: (record: StateRecord) => void | Promise<void>,
): Promise<void> {
	for (let offset = 0; ; offset += stateScanPageSize) {
		const page = await readStatePage(executor, table, offset);
		for (const record of page) await visit(record);
		if (page.length < stateScanPageSize) return;
	}
}

/** A row's primary key as one comparable string, with `:` between the parts of a composite key. */
export function stateRecordKey(
	table: StateTable,
	record: Readonly<Record<string, unknown>>,
): string {
	return table.primaryKey.map((column) => String(record[column])).join(':');
}

export function toStateRecord(table: StateTable, row: SqlRow): StateRecord {
	const record: Record<string, SqlValue> = {};
	for (const column of table.columns) record[column.name] = toSqlValue(column, row[column.name]);
	return record;
}

function toSqlValue(column: StateColumn, value: unknown): SqlValue {
	if (value === null || value === undefined) return null;
	if (column.kind === 'integer') return Number(value);
	return String(value);
}
