import type { PaginationInput, PaginationMeta } from '@/shared/application/types/pagination.type';

import type { SqlExecutor, SqlRow, SqlValue } from './sql-database.port';

import { readCount } from './row-reader';

export interface PageQuery {
	/** Column list, e.g. `*`. Must come from repository code, never from request input. */
	readonly select: string;
	readonly from: string;
	/** Condition without the `WHERE` keyword. */
	readonly where?: string;
	readonly params?: readonly SqlValue[];
	/** Must include a unique tiebreaker so pages are stable. */
	readonly orderBy: string;
	readonly page: PaginationInput;
}

export interface PageResult {
	readonly rows: readonly SqlRow[];
	readonly meta: PaginationMeta;
}

/** Runs one counted, ordered page query so repositories never load a whole table to paginate it. */
export async function queryPage(executor: SqlExecutor, query: PageQuery): Promise<PageResult> {
	const where = query.where === undefined ? '' : ` WHERE ${query.where}`;
	const params = query.params ?? [];
	const { page, pageSize } = query.page;

	const [countRows, rows] = await Promise.all([
		executor.all(`SELECT COUNT(*) AS total FROM ${query.from}${where}`, params),
		executor.all(
			`SELECT ${query.select} FROM ${query.from}${where} ORDER BY ${query.orderBy} LIMIT ? OFFSET ?`,
			[...params, pageSize, (page - 1) * pageSize],
		),
	]);
	const totalItems = readCount(countRows);

	return {
		rows,
		meta: {
			page,
			pageSize,
			totalItems,
			totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
		},
	};
}

/** `?, ?, ?` for an `IN (...)` list. Callers must handle the empty case themselves. */
export function placeholders(count: number): string {
	return Array.from({ length: count }, () => '?').join(', ');
}
