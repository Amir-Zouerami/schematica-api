import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { Migration } from '@/platform/database/migrations/migration';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { schemaMigrations } from '@/platform/database/migrations';
import { migrateDatabase } from '@/platform/database/migrations/migrate';
import { RowReader } from '@/platform/database/sql/row-reader';

import { deferred } from '../fixtures/deferred';

/**
 * Behaviour every SQL adapter must share. Registered once per engine so SQLite and PostgreSQL are held
 * to the same contract.
 */
export function describeSqlDatabaseContract(
	engine: string,
	createDatabase: () => Promise<SqlDatabase>,
): void {
	describe(`${engine} SQL database contract`, () => {
		let database: SqlDatabase;

		beforeEach(async () => {
			database = await createDatabase();
			await database.exec(
				'CREATE TABLE ledger (id TEXT PRIMARY KEY, amount INTEGER NOT NULL)',
			);
		});

		afterEach(async () => {
			await database.close();
		});

		async function amounts(): Promise<readonly string[]> {
			const rows = await database.all('SELECT id FROM ledger ORDER BY id');
			return rows.map((row) => new RowReader(row).text('id'));
		}

		it('binds parameters and reports affected rows', async () => {
			await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['a', 5]);
			const changed = await database.run('UPDATE ledger SET amount = ? WHERE id = ?', [
				9,
				'a',
			]);
			const rows = await database.all('SELECT amount FROM ledger WHERE id = ?', ['a']);

			expect(changed).toBe(1);
			expect(new RowReader(rows[0] ?? {}).integer('amount')).toBe(9);
		});

		it('commits every statement of a successful transaction', async () => {
			await database.transaction(async () => {
				await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['a', 1]);
				await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['b', 2]);
			});

			expect(await amounts()).toEqual(['a', 'b']);
		});

		it('rolls back everything when the transaction fails part way', async () => {
			await expect(
				database.transaction(async () => {
					await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['a', 1]);
					throw new Error('boom');
				}),
			).rejects.toThrow('boom');

			expect(await amounts()).toEqual([]);
		});

		it('refuses a statement that outlives its transaction', async () => {
			let late: Promise<unknown> = Promise.resolve();
			const ended = deferred();

			await database.transaction(async () => {
				late = ended.promise.then(() =>
					database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['late', 1]),
				);
			});
			ended.resolve();

			await expect(late).rejects.toThrow('transaction has already ended');
			expect(await amounts()).toEqual([]);
		});

		it('lets nested transactions join the outer one', async () => {
			await expect(
				database.transaction(async () => {
					await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['a', 1]);
					await database.transaction(async () => {
						await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', [
							'b',
							2,
						]);
					});
					throw new Error('outer failure');
				}),
			).rejects.toThrow('outer failure');

			expect(await amounts()).toEqual([]);
		});

		it('does not let concurrent work observe or be rolled back with an open transaction', async () => {
			let releaseTransaction: () => void = () => undefined;
			const hold = new Promise<void>((resolveHold) => {
				releaseTransaction = resolveHold;
			});

			const failing = database.transaction(async () => {
				await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['inside', 1]);
				await hold;
				throw new Error('rolled back');
			});
			const outside = database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', [
				'outside',
				2,
			]);

			releaseTransaction();
			await expect(failing).rejects.toThrow('rolled back');
			await outside;

			expect(await amounts()).toEqual(['outside']);
		});

		it('keeps concurrent transactions isolated from each other', async () => {
			await database.run('INSERT INTO ledger (id, amount) VALUES (?, ?)', ['counter', 0]);

			await Promise.all(
				Array.from({ length: 20 }, () =>
					database.transaction(async () => {
						const rows = await database.all('SELECT amount FROM ledger WHERE id = ?', [
							'counter',
						]);
						const current = new RowReader(rows[0] ?? {}).integer('amount');
						await database.run('UPDATE ledger SET amount = ? WHERE id = ?', [
							current + 1,
							'counter',
						]);
					}),
				),
			);

			const rows = await database.all('SELECT amount FROM ledger WHERE id = ?', ['counter']);
			expect(new RowReader(rows[0] ?? {}).integer('amount')).toBe(20);
		});

		it('upgrades an empty database with the shipped migrations and is idempotent', async () => {
			const first = await migrateDatabase(database, schemaMigrations);
			const second = await migrateDatabase(database, schemaMigrations);

			expect(first.appliedVersions).toEqual(
				schemaMigrations.map((migration) => migration.version),
			);
			expect(second.appliedVersions).toEqual([]);
			expect(second.currentVersion).toBe(first.currentVersion);
		});

		it('rolls back a migration that fails and records nothing for it', async () => {
			const broken: Migration = {
				version: 1,
				name: 'broken',
				script: 'CREATE TABLE ok_table (id TEXT PRIMARY KEY); CREATE TABLE ok_table (id TEXT);',
			};

			await expect(migrateDatabase(database, [broken])).rejects.toThrow();

			const rows = await database.all('SELECT version FROM schema_migrations');
			expect(rows).toHaveLength(0);
		});

		it('refuses a database that is ahead of this build', async () => {
			await migrateDatabase(database, [
				{ version: 1, name: 'one', script: 'CREATE TABLE one (id TEXT PRIMARY KEY)' },
				{ version: 2, name: 'two', script: 'CREATE TABLE two (id TEXT PRIMARY KEY)' },
			]);

			await expect(
				migrateDatabase(database, [
					{ version: 1, name: 'one', script: 'CREATE TABLE one (id TEXT PRIMARY KEY)' },
				]),
			).rejects.toThrow(/schema version 2/);
		});
	});
}
