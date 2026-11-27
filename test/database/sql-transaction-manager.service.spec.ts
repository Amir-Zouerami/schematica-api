import { describe, expect, it } from 'vitest';

import type { EnvService } from '@/platform/config/env.service';

import { SqlTransactionManager } from '@/platform/database/sql-transaction-manager.service';
import { RowReader } from '@/platform/database/sql/row-reader';
import { SqliteDatabase } from '@/platform/database/sql/sqlite-database';

async function createFixture(): Promise<{
	readonly database: SqliteDatabase;
	readonly transactions: SqlTransactionManager;
}> {
	const database = new SqliteDatabase(':memory:');
	await database.exec('CREATE TABLE notes (id TEXT PRIMARY KEY)');
	const env = { databaseProvider: 'sqlite' } as Pick<
		EnvService,
		'databaseProvider'
	> as EnvService;
	return { database, transactions: new SqlTransactionManager(database, env) };
}

async function noteIds(database: SqliteDatabase): Promise<readonly string[]> {
	const rows = await database.all('SELECT id FROM notes ORDER BY id');
	return rows.map((row) => new RowReader(row).text('id'));
}

/**
 * Use cases write through several repositories inside one operation; the guarantee that matters is
 * that all of those writes commit together or not at all.
 */
describe('SqlTransactionManager', () => {
	it('commits every write made by the operation', async () => {
		const { database, transactions } = await createFixture();

		await transactions.withTransaction(async () => {
			await database.run('INSERT INTO notes (id) VALUES (?)', ['a']);
			await database.run('INSERT INTO notes (id) VALUES (?)', ['b']);
		});

		expect(await noteIds(database)).toEqual(['a', 'b']);
	});

	it('undoes every write when the operation fails after the first one', async () => {
		const { database, transactions } = await createFixture();

		await expect(
			transactions.withTransaction(async () => {
				await database.run('INSERT INTO notes (id) VALUES (?)', ['a']);
				throw new Error('second repository failed');
			}),
		).rejects.toThrow('second repository failed');

		expect(await noteIds(database)).toEqual([]);
	});

	it('passes the provider through the transaction context', async () => {
		const { transactions } = await createFixture();

		const provider = await transactions.withTransaction((context) =>
			Promise.resolve(context.provider),
		);

		expect(provider).toBe('sqlite');
	});

	it('runs read-only work without opening a transaction', async () => {
		const { database, transactions } = await createFixture();
		await database.run('INSERT INTO notes (id) VALUES (?)', ['a']);

		const count = await transactions.withTransaction(
			async () => (await database.all('SELECT id FROM notes')).length,
			{ readOnly: true },
		);

		expect(count).toBe(1);
	});
});
