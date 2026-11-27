import type { EnvService } from '@/platform/config/env.service';
import type { SqlDatabase } from '@/platform/database/sql/sql-database.port';

import { SqlTransactionManager } from '@/platform/database/sql-transaction-manager.service';

/** The real transaction manager over a test database. */
export function createTransactionManager(database: SqlDatabase): SqlTransactionManager {
	const env: Pick<EnvService, 'databaseProvider'> = { databaseProvider: database.dialect };
	return new SqlTransactionManager(database, env as EnvService);
}
