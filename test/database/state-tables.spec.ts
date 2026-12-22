import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { RowReader } from '@/platform/database/sql/row-reader';
import { stateTables } from '@/platform/database/state/state-tables';

import { createMigratedDatabase, databaseEngines } from './engines';

interface ActualColumn {
	readonly name: string;
	readonly nullable: boolean;
	readonly kind: 'text' | 'integer';
}

async function describeTable(
	database: SqlDatabase,
	table: string,
): Promise<readonly ActualColumn[]> {
	if (database.dialect === 'sqlite') {
		const rows = await database.all(`PRAGMA table_info(${table})`);
		return rows.map((row) => {
			const reader = new RowReader(row);
			return {
				name: reader.text('name'),
				nullable: reader.integer('notnull') === 0 && reader.integer('pk') === 0,
				kind: reader.text('type').toUpperCase() === 'INTEGER' ? 'integer' : 'text',
			};
		});
	}

	const rows = await database.all(
		'SELECT column_name, is_nullable, data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = ? ORDER BY ordinal_position',
		[table],
	);
	return rows.map((row) => {
		const reader = new RowReader(row);
		return {
			name: reader.text('column_name'),
			nullable: reader.text('is_nullable') === 'YES',
			kind: reader.text('data_type') === 'integer' ? 'integer' : 'text',
		};
	});
}

async function listUserTables(database: SqlDatabase): Promise<readonly string[]> {
	const rows =
		database.dialect === 'sqlite'
			? await database.all(
					"SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
				)
			: await database.all(
					"SELECT table_name AS name FROM information_schema.tables WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'",
				);
	return rows.map((row) => new RowReader(row).text('name'));
}

describe.each(databaseEngines)('state table registry on $name', (engine) => {
	let database: SqlDatabase;

	beforeEach(async () => {
		database = await createMigratedDatabase(engine);
	});

	afterEach(async () => {
		await database.close();
	});

	it('registers every table that holds user data, and nothing else', async () => {
		const tables = (await listUserTables(database)).filter(
			(name) => name !== 'schema_migrations',
		);

		expect([...tables].sort()).toEqual(stateTables.map((table) => table.name).sort());
	});

	it.each(stateTables.map((table) => table.name))(
		'describes the columns of %s exactly as the schema defines them',
		async (tableName) => {
			const registered = stateTables.find((table) => table.name === tableName);
			const actual = await describeTable(database, tableName);

			expect(
				registered?.columns.map((column) => ({
					name: column.name,
					nullable: column.nullable,
					kind: column.kind,
				})),
			).toEqual(actual.map((column) => ({ ...column })));
		},
	);

	it('lists tables after the tables they reference', async () => {
		const order = stateTables.map((table) => table.name);
		const position = (name: string): number => order.indexOf(name);

		expect(position('projects')).toBeLessThan(position('project_memberships'));
		expect(position('namespaces')).toBeLessThan(position('projects'));
		expect(position('namespaces')).toBeLessThan(position('namespace_memberships'));
		expect(position('teams')).toBeLessThan(position('namespace_team_grants'));
		expect(position('auth_users')).toBeLessThan(position('auth_sessions'));
		expect(position('api_environments')).toBeLessThan(position('api_environment_variables'));
	});
});
