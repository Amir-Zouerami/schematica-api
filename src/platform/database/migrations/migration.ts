/**
 * A forward-only schema change. Scripts must run unchanged on SQLite and PostgreSQL, so they stick to
 * `TEXT` and `INTEGER` columns, ISO-8601 text for instants, and JSON stored as text.
 */
export interface Migration {
	readonly version: number;
	readonly name: string;
	readonly script: string;
}
