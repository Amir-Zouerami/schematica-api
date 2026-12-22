import { Inject, Injectable } from '@nestjs/common';

import type {
	LocalStateRestoreCollectionSummary,
	LocalStateRestoreCommand,
	LocalStateRestoreResult,
	LocalStateSnapshotValidationIssue,
	LocalStateSnapshotValidationResult,
} from '@/modules/admin/application/types/local-state-restore.interface';
import type { LocalStateSnapshotRepository } from '@/modules/admin/application/types/local-state-snapshot-repository.interface';
import type {
	LocalStateSnapshot,
	LocalStateSnapshotCollection,
} from '@/modules/admin/application/types/local-state-snapshot.interface';
import type { SqlDatabase, SqlValue } from '@/platform/database/sql/sql-database.port';
import type { StateRecord } from '@/platform/database/state/state-table-access';
import type { StateColumn, StateTable } from '@/platform/database/state/state-tables';

import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import { isUniqueViolation } from '@/platform/database/sql/unique-violation';
import { upsertRow } from '@/platform/database/sql/upsert';
import {
	countStateRows,
	forEachStateRecord,
	stateRecordKey,
} from '@/platform/database/state/state-table-access';
import { findStateTable, stateTables } from '@/platform/database/state/state-tables';
import { ApplicationError } from '@/shared/application/application-error';

import { upgradeLegacyImportJobs, upgradeLegacyProjects } from './legacy-snapshot';

interface ParsedCollection {
	readonly table: StateTable;
	readonly records: readonly StateRecord[];
}

interface ParsedSnapshot {
	readonly version: number | null;
	readonly exportedAt: string | null;
	readonly collections: readonly ParsedCollection[];
	readonly collectionCount: number;
	readonly recordCount: number;
	readonly issues: readonly LocalStateSnapshotValidationIssue[];
}

/**
 * Backup and restore of every registered table. Snapshots hold raw rows, so they can be restored onto
 * either database engine. A restore runs in one transaction: it applies completely or not at all.
 */
const projectNameConstraint = {
	sqlite: 'projects.name_key',
	postgres: 'projects_namespace_name_idx',
};

@Injectable()
export class SqlLocalStateSnapshotRepository implements LocalStateSnapshotRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	/** Read in one transaction, so no write lands between two tables of the same backup. */
	exportSnapshot(): Promise<LocalStateSnapshot> {
		return this.database.transaction(async () => {
			const collections: LocalStateSnapshotCollection[] = [];
			for (const table of stateTables) {
				const records: StateRecord[] = [];
				await forEachStateRecord(this.database, table, (record) => {
					records.push(record);
				});
				collections.push({ name: table.name, records });
			}
			return { version: 1, exportedAt: new Date().toISOString(), collections };
		});
	}

	async validateSnapshot(snapshot: unknown): Promise<LocalStateSnapshotValidationResult> {
		return this.toValidationResult(parseSnapshot(snapshot));
	}

	async restoreSnapshot(command: LocalStateRestoreCommand): Promise<LocalStateRestoreResult> {
		const parsed = parseSnapshot(command.snapshot);
		const validation = await this.toValidationResult(parsed);
		const base = {
			mode: command.mode,
			dryRun: command.dryRun,
			restoredAt: new Date().toISOString(),
		};
		if (parsed.issues.length > 0) return { ...validation, ...base };

		const summaries = await this.summarize(parsed.collections, command.mode);
		if (!command.dryRun) await this.write(parsed.collections, command.mode);

		return { ...validation, ...base, collections: summaries };
	}

	private async toValidationResult(
		parsed: ParsedSnapshot,
	): Promise<LocalStateSnapshotValidationResult> {
		const collections: LocalStateRestoreCollectionSummary[] = [];
		for (const collection of parsed.collections) {
			collections.push({
				name: collection.table.name,
				incomingCount: collection.records.length,
				existingCount: await countStateRows(this.database, collection.table),
				writtenCount: 0,
				insertedCount: 0,
				replacedCount: 0,
				skippedCount: 0,
			});
		}

		return {
			valid: parsed.issues.length === 0,
			version: parsed.version,
			exportedAt: parsed.exportedAt,
			collectionCount: parsed.collectionCount,
			recordCount: parsed.recordCount,
			collections,
			issues: parsed.issues,
		};
	}

	/** Counts what a restore would insert and replace, by comparing primary keys with current rows. */
	private async summarize(
		collections: readonly ParsedCollection[],
		mode: LocalStateRestoreCommand['mode'],
	): Promise<readonly LocalStateRestoreCollectionSummary[]> {
		const summaries: LocalStateRestoreCollectionSummary[] = [];
		for (const { table, records } of collections) {
			const existingKeys = new Set<string>();
			await forEachStateRecord(this.database, table, (record) => {
				existingKeys.add(stateRecordKey(table, record));
			});
			const replacedCount = records.filter((record) =>
				existingKeys.has(stateRecordKey(table, record)),
			).length;

			summaries.push({
				name: table.name,
				incomingCount: records.length,
				existingCount: existingKeys.size,
				writtenCount: mode === 'replace' || records.length > 0 ? records.length : 0,
				insertedCount: records.length - replacedCount,
				replacedCount,
				skippedCount: 0,
			});
		}
		return summaries;
	}

	private async write(
		collections: readonly ParsedCollection[],
		mode: LocalStateRestoreCommand['mode'],
	): Promise<void> {
		try {
			await this.apply(collections, mode);
		} catch (error) {
			if (isUniqueViolation(error, projectNameConstraint)) {
				throw new ApplicationError(
					'RESOURCE_CONFLICT',
					'A project in the snapshot has the same name as another in its namespace. Restore in replace mode, or rename one of them first.',
				);
			}
			throw error;
		}
	}

	private apply(
		collections: readonly ParsedCollection[],
		mode: LocalStateRestoreCommand['mode'],
	): Promise<void> {
		return this.database.transaction(async () => {
			if (mode === 'replace') {
				for (const { table } of [...collections].reverse()) {
					await this.database.run(`DELETE FROM ${table.name}`);
				}
			}
			for (const { table, records } of collections) {
				for (const record of records) {
					await upsertRow(
						this.database,
						{ table: table.name, key: table.primaryKey },
						record,
					);
				}
			}
		});
	}
}

function parseSnapshot(value: unknown): ParsedSnapshot {
	const issues: LocalStateSnapshotValidationIssue[] = [];
	const issue = (
		code: LocalStateSnapshotValidationIssue['code'],
		message: string,
		collectionName: string | null = null,
		recordIndex: number | null = null,
	): void => {
		issues.push({ code, message, collectionName, recordIndex });
	};

	if (!isRecord(value)) {
		issue('INVALID_VERSION', 'A snapshot must be a JSON object.');
		return {
			version: null,
			exportedAt: null,
			collections: [],
			collectionCount: 0,
			recordCount: 0,
			issues,
		};
	}

	const version = typeof value.version === 'number' ? value.version : null;
	if (version !== 1) issue('INVALID_VERSION', 'Only snapshot version 1 is supported.');
	const exportedAt = typeof value.exportedAt === 'string' ? value.exportedAt : null;

	const rawCollections = Array.isArray(value.collections) ? value.collections : null;
	if (rawCollections === null) {
		issue('INVALID_COLLECTION', 'A snapshot must contain a collections array.');
		return { version, exportedAt, collections: [], collectionCount: 0, recordCount: 0, issues };
	}

	const seen = new Set<string>();
	const collections: ParsedCollection[] = [];
	for (const rawCollection of rawCollections) {
		const parsed = parseCollection(rawCollection, seen, issue);
		if (parsed !== null) collections.push(parsed);
	}

	// Parents must be written before children, whatever order the snapshot listed them in.
	const order = new Map(stateTables.map((table, index) => [table.name, index]));
	collections.sort(
		(left, right) => (order.get(left.table.name) ?? 0) - (order.get(right.table.name) ?? 0),
	);

	return {
		version,
		exportedAt,
		collections,
		collectionCount: collections.length,
		recordCount: collections.reduce(
			(total, collection) => total + collection.records.length,
			0,
		),
		issues,
	};
}

type IssueReporter = (
	code: LocalStateSnapshotValidationIssue['code'],
	message: string,
	collectionName?: string | null,
	recordIndex?: number | null,
) => void;

function parseCollection(
	value: unknown,
	seen: Set<string>,
	issue: IssueReporter,
): ParsedCollection | null {
	if (!isRecord(value) || typeof value.name !== 'string' || !Array.isArray(value.records)) {
		issue('INVALID_COLLECTION', 'Each collection needs a name and a records array.');
		return null;
	}

	const table = findStateTable(value.name);
	if (table === undefined) {
		issue('INVALID_COLLECTION', `Unknown collection "${value.name}".`, value.name);
		return null;
	}
	if (seen.has(table.name)) {
		issue(
			'DUPLICATE_COLLECTION',
			`Collection "${table.name}" appears more than once.`,
			table.name,
		);
		return null;
	}
	seen.add(table.name);

	const keys = new Set<string>();
	const records: StateRecord[] = [];
	const incoming = upgradeLegacyRecords(table.name, value.records);
	for (const [index, raw] of incoming.entries()) {
		const record = parseRecord(table, raw, index, issue);
		if (record === null) continue;

		const key = stateRecordKey(table, record);
		if (keys.has(key)) {
			issue('INVALID_RECORD', `Duplicate primary key "${key}".`, table.name, index);
			continue;
		}
		keys.add(key);
		records.push(record);
	}
	return { table, records };
}

function parseRecord(
	table: StateTable,
	raw: unknown,
	index: number,
	issue: IssueReporter,
): StateRecord | null {
	if (!isRecord(raw)) {
		issue('INVALID_RECORD', 'A record must be a JSON object.', table.name, index);
		return null;
	}

	const known = new Set(table.columns.map((column) => column.name));
	const unexpected = Object.keys(raw).filter((name) => !known.has(name));
	if (unexpected.length > 0) {
		issue('INVALID_RECORD', `Unknown columns: ${unexpected.join(', ')}.`, table.name, index);
		return null;
	}

	const record: Record<string, SqlValue> = {};
	for (const column of table.columns) {
		const problem = checkColumn(column, raw[column.name]);
		if (problem !== null) {
			issue('INVALID_RECORD', `Column "${column.name}" ${problem}.`, table.name, index);
			return null;
		}
		record[column.name] = raw[column.name] === undefined ? null : toSqlValue(raw[column.name]);
	}
	// The column accepts NULL only because SQLite cannot add it as required; a project has a namespace.
	if (table.name === 'projects' && record['namespace_id'] === null) {
		issue('INVALID_RECORD', 'Column "namespace_id" is required.', table.name, index);
		return null;
	}
	return record;
}

/** Snapshots from before a column existed get what the upgrade of the database gives it. */
function upgradeLegacyRecords(table: string, records: readonly unknown[]): readonly unknown[] {
	if (table === 'projects') return upgradeLegacyProjects(records);
	if (table === 'import_jobs') return upgradeLegacyImportJobs(records);
	return records;
}

function checkColumn(column: StateColumn, value: unknown): string | null {
	if (value === null || value === undefined) {
		return column.nullable ? null : 'is required';
	}
	if (column.kind === 'integer') {
		return typeof value === 'number' && Number.isInteger(value) ? null : 'must be an integer';
	}
	if (typeof value !== 'string') return 'must be text';
	if (column.json && !isValidJson(value)) return 'must contain valid JSON';
	return null;
}

function toSqlValue(value: unknown): SqlValue {
	return typeof value === 'string' || typeof value === 'number' ? value : null;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidJson(value: string): boolean {
	try {
		JSON.parse(value);
		return true;
	} catch {
		return false;
	}
}
