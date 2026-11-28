import { Client } from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { schemaMigrations } from '@/platform/database/migrations';
import { migrateDatabase } from '@/platform/database/migrations/migrate';

import { deferred } from '../fixtures/deferred';
import { postgresEngine } from './engines';
import { describeSqlDatabaseContract } from './sql-database.contract';

describe.skipIf(postgresEngine === null)('PostgreSQL', () => {
	const engine = postgresEngine;
	if (engine === null) return;
	describeSqlDatabaseContract('PostgreSQL', () => engine.create());

	describe('under trouble', () => {
		let database: SqlDatabase;

		beforeEach(async () => {
			database = await engine.create();
		});

		afterEach(async () => {
			await database.close();
		});

		/** Ends every other connection to this test's database, as a server restart would. */
		const dropConnections = async () => {
			const url = new URL(process.env.TEST_POSTGRES_URL ?? '');
			url.pathname = `/${database.location}`;
			const other = new Client({ connectionString: url.toString() });
			await other.connect();
			await other.query(
				'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()',
			);
			await other.end();
			await new Promise((resolve) => setTimeout(resolve, 200));
		};

		it('keeps running when an idle connection is dropped', async () => {
			await database.all('SELECT 1');

			await dropConnections();

			await expect(database.all('SELECT 1 AS one')).resolves.toEqual([{ one: 1 }]);
		});

		it('keeps running when a connection is dropped in the middle of a transaction', async () => {
			await expect(
				database.transaction(async () => {
					await dropConnections();
					await database.all('SELECT 1');
				}),
			).rejects.toThrow();

			await expect(database.all('SELECT 1 AS one')).resolves.toEqual([{ one: 1 }]);
		});

		it('still answers reads while many writes wait their turn', async () => {
			const gate = deferred();
			// The test pool holds five connections; these writers outnumber it.
			const writers = Array.from({ length: 8 }, () =>
				database.transaction(() => gate.promise),
			);
			await new Promise((resolve) => setTimeout(resolve, 200));

			const read = await Promise.race([
				database.all('SELECT 1 AS one'),
				new Promise((resolve) => setTimeout(() => resolve('starved'), 1_000)),
			]);
			gate.resolve();
			await Promise.allSettled(writers);

			expect(read).toEqual([{ one: 1 }]);
		});

		it('lets two servers start on an empty database at once', async () => {
			for (let round = 0; round < 5; round += 1) {
				await database.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public');

				const results = await Promise.all([
					migrateDatabase(database, schemaMigrations),
					migrateDatabase(database, schemaMigrations),
				]);

				const applied = results.flatMap((result) => result.appliedVersions);
				expect(applied.sort((left, right) => left - right)).toEqual(
					schemaMigrations.map((migration) => migration.version),
				);
			}
		});
	});
});
