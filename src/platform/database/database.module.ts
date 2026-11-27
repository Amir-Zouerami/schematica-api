import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';

import { EnvModule } from '@/platform/config/env.module';
import { EnvService } from '@/platform/config/env.service';
import { TRANSACTION_MANAGER } from '@/shared/application/tokens/transaction-manager.token';

import type { SqlDatabase } from './sql/sql-database.port';

import { DatabasePlatformService } from './database-platform.service';
import { DatabaseStatisticsService } from './database-statistics.service';
import { schemaMigrations } from './migrations';
import { migrateDatabase } from './migrations/migrate';
import { SqlTransactionManager } from './sql-transaction-manager.service';
import { createSqlDatabase } from './sql/create-sql-database';
import { SQL_DATABASE } from './sql/sql-database.token';

/**
 * Opens the configured database, brings its schema up to date before the application starts serving,
 * and exposes the stable transaction contract. Concrete drivers stay behind the SQL port.
 */
@Global()
@Module({
	imports: [EnvModule],
	providers: [
		{
			provide: SQL_DATABASE,
			inject: [EnvService],
			useFactory: async (env: EnvService): Promise<SqlDatabase> => {
				const database = createSqlDatabase({
					provider: env.databaseProvider,
					url: env.databaseUrl,
					workingDirectory: process.cwd(),
					postgres: {
						poolMax: env.databasePoolMax,
						connectionTimeoutMs: env.databaseConnectionTimeoutMs,
						idleTimeoutMs: env.databaseIdleTimeoutMs,
						sslMode: env.databaseSslMode,
					},
				});
				try {
					await migrateDatabase(database, schemaMigrations);
				} catch (error) {
					await database.close().catch(() => undefined);
					throw error;
				}
				return database;
			},
		},
		DatabasePlatformService,
		DatabaseStatisticsService,
		SqlTransactionManager,
		{ provide: TRANSACTION_MANAGER, useExisting: SqlTransactionManager },
	],
	exports: [
		SQL_DATABASE,
		DatabasePlatformService,
		DatabaseStatisticsService,
		TRANSACTION_MANAGER,
	],
})
export class DatabaseModule implements OnApplicationShutdown {
	constructor(@Inject(SQL_DATABASE) private readonly database: SqlDatabase) {}

	async onApplicationShutdown(): Promise<void> {
		await this.database.close();
	}
}
