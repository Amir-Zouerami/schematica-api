import { Inject, Injectable } from '@nestjs/common';

import type {
	LocalStateCollectionCompactionResult,
	LocalStateCollectionIntegrity,
	LocalStateCompactionCommand,
	LocalStateCompactionResult,
	LocalStateIntegrityIssue,
	LocalStateIntegrityReport,
	LocalStateMaintenanceRepository,
} from '@/modules/admin/application/types/local-state-maintenance.interface';
import type { SqlDatabase, SqlValue } from '@/platform/database/sql/sql-database.port';
import type { StateTable } from '@/platform/database/state/state-tables';

import { RowReader } from '@/platform/database/sql/row-reader';
import { SQL_DATABASE } from '@/platform/database/sql/sql-database.token';
import {
	countStateRows,
	forEachStateRecord,
	measureStateTableBytes,
	stateRecordKey,
} from '@/platform/database/state/state-table-access';
import { findStateTable, stateTables } from '@/platform/database/state/state-tables';

interface MalformedRow {
	/** Primary key values in the table's key column order, safe to bind as parameters. */
	readonly keyValues: readonly SqlValue[];
}

interface TableInspection {
	readonly table: StateTable;
	readonly itemCount: number;
	readonly sizeBytes: number;
	readonly malformedRows: readonly MalformedRow[];
	readonly issues: readonly LocalStateIntegrityIssue[];
}

/**
 * Integrity checks and compaction over the registered state tables. A row is malformed when a column
 * that must hold JSON does not parse; compaction removes such rows because nothing can read them.
 */
@Injectable()
export class SqlLocalStateMaintenanceRepository implements LocalStateMaintenanceRepository {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async checkIntegrity(): Promise<LocalStateIntegrityReport> {
		const inspections = await Promise.all(stateTables.map((table) => this.inspect(table)));
		const databaseIssues = await this.checkDatabaseLevelIntegrity();
		return this.buildReport(inspections, databaseIssues);
	}

	async compact(command: LocalStateCompactionCommand): Promise<LocalStateCompactionResult> {
		const requested = command.collections ?? stateTables.map((table) => table.name);
		const results: LocalStateCollectionCompactionResult[] = [];

		for (const name of requested) {
			results.push(await this.compactCollection(name, command.dryRun));
		}

		if (!command.dryRun && results.some((result) => result.compacted)) {
			await this.database.exec('VACUUM');
		}

		const integrity = await this.checkIntegrity();
		return {
			compactedAt: new Date().toISOString(),
			provider: this.database.dialect,
			location: this.database.location,
			dryRun: command.dryRun,
			collectionCount: results.length,
			compactedCollectionCount: results.filter((result) => result.compacted).length,
			skippedCollectionCount: results.filter((result) => !result.compacted).length,
			beforeRecordCount: sum(results.map((result) => result.beforeCount)),
			afterRecordCount: sum(results.map((result) => result.afterCount)),
			removedMalformedRecordCount: sum(
				results.map((result) => result.removedMalformedRecordCount),
			),
			integrity,
			collections: results,
		};
	}

	private async compactCollection(
		name: string,
		dryRun: boolean,
	): Promise<LocalStateCollectionCompactionResult> {
		const table = findStateTable(name);
		if (table === undefined) {
			return emptyResult(name, 'Unknown collection.');
		}

		const { itemCount, malformedRows } = await this.inspect(table);
		const removable = malformedRows.length;
		if (removable === 0) {
			return {
				...emptyResult(name, 'Nothing to compact.'),
				beforeCount: itemCount,
				afterCount: itemCount,
			};
		}
		if (dryRun) {
			return {
				name,
				compacted: false,
				skippedReason: 'Dry run; nothing was written.',
				beforeCount: itemCount,
				afterCount: itemCount - removable,
				removedMalformedRecordCount: removable,
			};
		}

		await this.deleteRows(table, malformedRows);
		return {
			name,
			compacted: true,
			skippedReason: null,
			beforeCount: itemCount,
			afterCount: itemCount - removable,
			removedMalformedRecordCount: removable,
		};
	}

	private async deleteRows(table: StateTable, rows: readonly MalformedRow[]): Promise<void> {
		const condition = table.primaryKey.map((column) => `${column} = ?`).join(' AND ');
		await this.database.transaction(async () => {
			for (const row of rows) {
				await this.database.run(
					`DELETE FROM ${table.name} WHERE ${condition}`,
					row.keyValues,
				);
			}
		});
	}

	private async inspect(table: StateTable): Promise<TableInspection> {
		const jsonColumns = table.columns.filter((column) => column.json);
		const malformedRows: MalformedRow[] = [];
		const issues: LocalStateIntegrityIssue[] = [];

		if (jsonColumns.length > 0) {
			await forEachStateRecord(this.database, table, (record) => {
				const broken = jsonColumns.filter((column) => !isValidJson(record[column.name]));
				if (broken.length === 0) return;

				const key = stateRecordKey(table, record);
				malformedRows.push({
					keyValues: table.primaryKey.map((column) => record[column] ?? null),
				});
				issues.push({
					code: 'INVALID_JSON',
					message: `Column ${broken.map((column) => column.name).join(', ')} does not contain valid JSON.`,
					collectionName: table.name,
					recordKey: key,
				});
			});
		}

		return {
			table,
			itemCount: await countStateRows(this.database, table),
			sizeBytes: await measureStateTableBytes(this.database, table),
			malformedRows,
			issues,
		};
	}

	/** SQLite can verify its own file and foreign keys; PostgreSQL enforces both at write time. */
	private async checkDatabaseLevelIntegrity(): Promise<readonly LocalStateIntegrityIssue[]> {
		if (this.database.dialect !== 'sqlite') return [];

		const issues: LocalStateIntegrityIssue[] = [];
		const integrity = await this.database.all('PRAGMA integrity_check');
		for (const row of integrity) {
			const message = new RowReader(row).text('integrity_check');
			if (message !== 'ok') {
				issues.push({
					code: 'DATABASE_INTEGRITY',
					message,
					collectionName: null,
					recordKey: null,
				});
			}
		}

		const foreignKeys = await this.database.all('PRAGMA foreign_key_check');
		for (const row of foreignKeys) {
			const reader = new RowReader(row);
			issues.push({
				code: 'FOREIGN_KEY_VIOLATION',
				message: `A row references a missing ${reader.text('parent')} row.`,
				collectionName: reader.text('table'),
				recordKey: null,
			});
		}
		return issues;
	}

	private async buildReport(
		inspections: readonly TableInspection[],
		databaseIssues: readonly LocalStateIntegrityIssue[],
	): Promise<LocalStateIntegrityReport> {
		const collections: LocalStateCollectionIntegrity[] = inspections.map((inspection) => ({
			name: inspection.table.name,
			valid: inspection.issues.length === 0,
			itemCount: inspection.itemCount,
			malformedRecordCount: inspection.malformedRows.length,
			sizeBytes: inspection.sizeBytes,
			issues: inspection.issues,
		}));
		const issues = [
			...collections.flatMap((collection) => collection.issues),
			...databaseIssues,
		];
		const migrations = await this.readMigrationState();

		return {
			checkedAt: new Date().toISOString(),
			provider: this.database.dialect,
			location: this.database.location,
			schemaVersion: migrations.version,
			schemaMigrationCount: migrations.count,
			valid: issues.length === 0,
			collectionCount: collections.length,
			recordCount: sum(collections.map((collection) => collection.itemCount)),
			issueCount: issues.length,
			collections,
			issues,
		};
	}

	private async readMigrationState(): Promise<{
		readonly version: number;
		readonly count: number;
	}> {
		const rows = await this.database.all(
			'SELECT COALESCE(MAX(version), 0) AS version, COUNT(*) AS total FROM schema_migrations',
		);
		const [row] = rows;
		if (row === undefined) return { version: 0, count: 0 };
		const reader = new RowReader(row);
		return { version: reader.integer('version'), count: reader.integer('total') };
	}
}

function isValidJson(value: unknown): boolean {
	if (typeof value !== 'string') return false;
	try {
		JSON.parse(value);
		return true;
	} catch {
		return false;
	}
}

function emptyResult(name: string, skippedReason: string): LocalStateCollectionCompactionResult {
	return {
		name,
		compacted: false,
		skippedReason,
		beforeCount: 0,
		afterCount: 0,
		removedMalformedRecordCount: 0,
	};
}

function sum(values: readonly number[]): number {
	return values.reduce((total, value) => total + value, 0);
}
