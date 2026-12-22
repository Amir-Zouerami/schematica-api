export interface UniqueConstraint {
	/** As SQLite names it in its message, `table.column`. */
	readonly sqlite: string;
	/** The name PostgreSQL reports for the unique index or constraint. */
	readonly postgres: string;
}

/**
 * Whether a write failed because it would repeat what a unique index forbids. Callers that can tell
 * a person what to change use this instead of letting a database message reach them.
 */
export function isUniqueViolation(error: unknown, constraint: UniqueConstraint): boolean {
	if (typeof error !== 'object' || error === null) return false;
	const {
		code,
		message,
		constraint: reported,
	} = error as {
		code?: unknown;
		message?: unknown;
		constraint?: unknown;
	};
	if (code === '23505') return reported === constraint.postgres;
	return (
		typeof message === 'string' &&
		message.startsWith('UNIQUE constraint failed') &&
		message.includes(constraint.sqlite)
	);
}
