import type { z } from 'zod';

import type { EntityId } from '@/shared/domain/types/entity-id.type';

import { parseEntityId } from '@/shared/domain/entity-id';

import type { SqlRow } from './sql-database.port';

/** JSON-compatible value as stored in text columns. Structurally equal to the OpenAPI JSON types. */
export type JsonValue =
	| string
	| number
	| boolean
	| null
	| readonly JsonValue[]
	| { readonly [key: string]: JsonValue };

export type JsonObject = { readonly [key: string]: JsonValue };

/**
 * Typed access to result rows. Drivers return loosely typed values, so every read is checked and a
 * mismatch fails loudly with the table column instead of leaking a wrong type into the domain.
 */
export class RowReader {
	constructor(private readonly row: SqlRow) {}

	text(column: string): string {
		const value = this.row[column];
		if (typeof value !== 'string') throw columnError(column, 'text', value);
		return value;
	}

	entityId(column: string): EntityId {
		return parseEntityId(this.text(column));
	}

	nullableEntityId(column: string): EntityId | null {
		const value = this.nullableText(column);
		return value === null ? null : parseEntityId(value);
	}

	nullableText(column: string): string | null {
		const value = this.row[column];
		if (value === null || value === undefined) return null;
		if (typeof value !== 'string') throw columnError(column, 'text', value);
		return value;
	}

	/** Reads a text column that must be one of a closed set, narrowing it without a cast. */
	oneOf<TValue extends string>(column: string, allowed: readonly TValue[]): TValue {
		const value = this.text(column);
		const match = allowed.find((candidate) => candidate === value);
		if (match === undefined) {
			throw new Error(
				`Column "${column}" holds "${value}", expected one of: ${allowed.join(', ')}.`,
			);
		}
		return match;
	}

	nullableOneOf<TValue extends string>(
		column: string,
		allowed: readonly TValue[],
	): TValue | null {
		return this.nullableText(column) === null ? null : this.oneOf(column, allowed);
	}

	date(column: string): Date {
		return new Date(this.text(column));
	}

	nullableDate(column: string): Date | null {
		const value = this.nullableText(column);
		return value === null ? null : new Date(value);
	}

	integer(column: string): number {
		const value = this.row[column];
		if (typeof value === 'number' && Number.isInteger(value)) return value;
		if (typeof value === 'bigint') return Number(value);
		if (typeof value === 'string' && /^-?\d+$/.test(value)) return Number(value);
		throw columnError(column, 'integer', value);
	}

	boolean(column: string): boolean {
		return this.integer(column) !== 0;
	}

	/** Parses a JSON text column and validates it against the schema describing the stored shape. */
	json<TValue>(column: string, schema: z.ZodType<TValue>): TValue {
		return parseJsonColumn(column, this.text(column), schema);
	}

	/**
	 * Reads a JSON object that this application serialized itself, such as an OpenAPI document. Only
	 * the top level is checked: validating every node of a multi-megabyte document on each read would
	 * cost far more than it protects, and the writer only ever serializes `JsonObject` values.
	 */
	jsonObject(column: string): JsonObject {
		const text = this.text(column);
		let parsed: unknown;
		try {
			parsed = JSON.parse(text);
		} catch (error) {
			throw new Error(`Column "${column}" does not contain valid JSON.`, { cause: error });
		}
		if (!isJsonObject(parsed)) throw columnError(column, 'a JSON object', parsed);
		return parsed;
	}

	nullableJson<TValue>(column: string, schema: z.ZodType<TValue>): TValue | null {
		const text = this.nullableText(column);
		return text === null ? null : parseJsonColumn(column, text, schema);
	}
}

export function readRows<TItem>(
	rows: readonly SqlRow[],
	map: (reader: RowReader) => TItem,
): readonly TItem[] {
	return rows.map((row) => map(new RowReader(row)));
}

export function readOptionalRow<TItem>(
	rows: readonly SqlRow[],
	map: (reader: RowReader) => TItem,
): TItem | null {
	const [row] = rows;
	return row === undefined ? null : map(new RowReader(row));
}

/** Reads the single integer a `SELECT COUNT(*) AS total` style query returns. */
export function readCount(rows: readonly SqlRow[], column = 'total'): number {
	const [row] = rows;
	return row === undefined ? 0 : new RowReader(row).integer(column);
}

export function toJsonText(value: unknown): string {
	return JSON.stringify(value);
}

export function toIsoText(date: Date): string {
	return date.toISOString();
}

export function toNullableIsoText(date: Date | null): string | null {
	return date === null ? null : date.toISOString();
}

function isJsonObject(value: unknown): value is JsonObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJsonColumn<TValue>(column: string, text: string, schema: z.ZodType<TValue>): TValue {
	let parsed: unknown;
	try {
		parsed = JSON.parse(text);
	} catch (error) {
		throw new Error(`Column "${column}" does not contain valid JSON.`, { cause: error });
	}

	const result = schema.safeParse(parsed);
	if (!result.success) {
		throw new Error(
			`Column "${column}" does not match its stored shape: ${result.error.message}`,
		);
	}
	return result.data;
}

function columnError(column: string, expected: string, actual: unknown): Error {
	return new Error(`Column "${column}" should be ${expected} but was ${describe(actual)}.`);
}

function describe(value: unknown): string {
	if (value === null) return 'null';
	if (value === undefined) return 'missing';
	return typeof value;
}
