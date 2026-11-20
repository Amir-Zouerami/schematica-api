import { describe } from 'vitest';

import { postgresEngine } from './engines';
import { describeSqlDatabaseContract } from './sql-database.contract';

describe.skipIf(postgresEngine === null)('PostgreSQL', () => {
	if (postgresEngine === null) return;
	describeSqlDatabaseContract('PostgreSQL', () => postgresEngine.create());
});
