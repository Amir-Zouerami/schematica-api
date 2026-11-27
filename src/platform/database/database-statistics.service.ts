import { Inject, Injectable } from '@nestjs/common';

import type { SqlDatabase } from './sql/sql-database.port';
import type { DatabaseStatistics } from './types/database-statistics.interface';

import { RowReader } from './sql/row-reader';
import { SQL_DATABASE } from './sql/sql-database.token';
import { countStateRows, measureStateTableBytes } from './state/state-table-access';
import { stateTables } from './state/state-tables';

@Injectable()
export class DatabaseStatisticsService {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async getStatistics(): Promise<DatabaseStatistics> {
		const [migrations, tables] = await Promise.all([
			this.database.all(
				'SELECT COALESCE(MAX(version), 0) AS version, COUNT(*) AS total FROM schema_migrations',
			),
			Promise.all(
				stateTables.map(async (table) => ({
					name: table.name,
					itemCount: await countStateRows(this.database, table),
					sizeBytes: await measureStateTableBytes(this.database, table),
				})),
			),
		]);
		const migration = new RowReader(migrations[0] ?? {});

		return {
			provider: this.database.dialect,
			location: this.database.location,
			transactional: true,
			schemaVersion: migration.integer('version'),
			schemaMigrationCount: migration.integer('total'),
			tables,
		};
	}
}
